import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth/session";
import { connectToDB } from "@/lib/db/mongoose";
import { ScanRecord } from "@/lib/models";
import { deleteOctImageFromGridFS, uploadOctImageToGridFS } from "@/lib/storage/gridfs";

export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const ALLOWED_EXT = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const VALID_ML_CLASSES = new Set([
  "CNV",
  "DME",
  "DRUSEN",
  "NORMAL",
  "Uncertain Prediction",
]);

interface MlPredictPayload {
  status?: string;
  prediction?: string;
  top_class?: string;
  confidence?: number;
  probabilities?: {
    CNV: number;
    DME: number;
    DRUSEN: number;
    NORMAL: number;
  } | null;
  warnings?: string[];
  disclaimer?: string;
  error?: string;
  detail?: string;
  message?: string;
}

function getFileExtension(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx).toLowerCase() : "";
}

export async function POST(req: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { success: false, error: "Authentication required." },
      { status: 401 },
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid multipart upload request." },
      { status: 400 },
    );
  }

  const uploaded = formData.get("file");
  if (!uploaded || !(uploaded instanceof File)) {
    return NextResponse.json(
      { success: false, error: "Please attach a grayscale retinal OCT image file." },
      { status: 400 },
    );
  }

  const ext = getFileExtension(uploaded.name || "");
  const mime = (uploaded.type || "").toLowerCase();

  if ((ext && !ALLOWED_EXT.has(ext)) || (mime && !ALLOWED_MIME.has(mime))) {
    return NextResponse.json(
      {
        success: false,
        error: "Unsupported file format. Please upload a JPG, PNG, or WEBP grayscale OCT scan.",
      },
      { status: 415 },
    );
  }

  if (uploaded.size <= 0) {
    return NextResponse.json(
      { success: false, error: "The uploaded file is empty." },
      { status: 400 },
    );
  }

  if (uploaded.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { success: false, error: "Image size exceeds the 10 MB limit." },
      { status: 413 },
    );
  }

  const mlBaseUrl = (process.env.ML_SERVICE_URL || process.env.NEXT_PUBLIC_API_URL || "")
    .trim()
    .replace(/\/+$/, "");
  if (!mlBaseUrl) {
    return NextResponse.json(
      { success: false, error: "ML service URL is not configured on the server." },
      { status: 503 },
    );
  }

  const fileBytes = Buffer.from(await uploaded.arrayBuffer());
  const normalizedMime = mime || (ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg");

  // Forward upload server-side to FastAPI; client-supplied predictions are NEVER accepted.
  const forwardForm = new FormData();
  forwardForm.append(
    "file",
    new Blob([fileBytes], { type: normalizedMime }),
    uploaded.name || "oct_scan.png",
  );

  let mlResponse: Response;
  try {
    mlResponse = await fetch(`${mlBaseUrl}/predict`, {
      method: "POST",
      body: forwardForm,
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error:
          "Cannot connect to the EyeDoc ML service. Please ensure FastAPI is running on port 8000.",
      },
      { status: 503 },
    );
  }

  let mlData: MlPredictPayload;
  try {
    mlData = (await mlResponse.json()) as MlPredictPayload;
  } catch {
    return NextResponse.json(
      { success: false, error: "ML service returned an unreadable response." },
      { status: 502 },
    );
  }

  if (!mlResponse.ok) {
    return NextResponse.json(
      {
        success: false,
        status: mlData.status || "error",
        prediction: mlData.prediction || "Invalid Image",
        error: mlData.error || mlData.detail || "ML service rejected the uploaded image.",
      },
      { status: mlResponse.status },
    );
  }

  const predictedClass = typeof mlData.prediction === "string" ? mlData.prediction.trim() : "";
  const confidence = typeof mlData.confidence === "number" ? mlData.confidence : Number.NaN;

  if (!VALID_ML_CLASSES.has(predictedClass) || !Number.isFinite(confidence) || confidence < 0 || confidence > 1) {
    return NextResponse.json(
      { success: false, error: "ML service returned incomplete prediction metadata." },
      { status: 502 },
    );
  }

  // Persist original image in private MongoDB GridFS + immutable ScanRecord document.
  let gridFsFileId: string | null = null;
  try {
    gridFsFileId = await uploadOctImageToGridFS(fileBytes, {
      filename: uploaded.name || "oct_scan.png",
      contentType: normalizedMime,
      ownerId: session.user.id,
    });

    await connectToDB();
    const scanDoc = await ScanRecord.create({
      patientId: session.user.id,
      uploadedByUserId: session.user.id,
      fileName: (uploaded.name || "oct_scan.png").slice(0, 255),
      gridFsFileId,
      mimeType: normalizedMime,
      fileSizeBytes: fileBytes.length,
      modelName: "MobileNetV3Large",
      modelVersion: "1.0.0",
      mlStatus: mlData.status === "uncertain" ? "uncertain" : "ok",
      predictedClass,
      topClass: typeof mlData.top_class === "string" ? mlData.top_class : undefined,
      confidence,
      probabilities: mlData.probabilities || undefined,
      warnings: Array.isArray(mlData.warnings) ? mlData.warnings : [],
      disclaimer:
        typeof mlData.disclaimer === "string" && mlData.disclaimer.trim()
          ? mlData.disclaimer
          : "This AI-assisted screening output is for informational and research support only. It is not a clinically confirmed medical diagnosis. Please consult a qualified ophthalmologist.",
      sharedWithDoctorIds: [],
      reviewStatus: "unshared",
    });

    const scanId = String(scanDoc._id);
    return NextResponse.json(
      {
        success: true,
        scanId,
        redirectTo: `/result/${scanId}`,
        prediction: predictedClass,
        confidence,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to persist scan record:", error);
    if (gridFsFileId) {
      await deleteOctImageFromGridFS(gridFsFileId).catch(() => {});
    }
    return NextResponse.json(
      { success: false, error: "Could not save the screening record to MongoDB." },
      { status: 500 },
    );
  }
}
