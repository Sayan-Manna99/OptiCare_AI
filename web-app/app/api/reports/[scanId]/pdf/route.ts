import { NextResponse } from "next/server";
import crypto from "crypto";
import { ObjectId } from "mongodb";
import { getServerSession } from "@/lib/auth/session";
import { connectToDB } from "@/lib/db/mongoose";
import { PatientProfile, Report, ScanRecord } from "@/lib/models";
import { downloadOctImageFromGridFS } from "@/lib/storage/gridfs";
import { generateEyeDocReportPdf } from "@/lib/pdf/generate-report";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ scanId: string }> },
) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { scanId } = await context.params;
  if (!ObjectId.isValid(scanId)) {
    return NextResponse.json({ error: "Invalid scan ID." }, { status: 400 });
  }

  try {
    await connectToDB();
    const scan = await ScanRecord.findById(scanId).lean();
    if (!scan) {
      return NextResponse.json({ error: "Scan record not found." }, { status: 404 });
    }

    const isOwner = scan.patientId === session.user.id;
    const isAuthorizedDoctor =
      session.user.role === "doctor" &&
      (scan.uploadedByUserId === session.user.id ||
        scan.sharedWithDoctorIds.includes(session.user.id));

    if (!isOwner && !isAuthorizedDoctor) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const patientProfile = await PatientProfile.findOne({ userId: scan.patientId }).lean();

    // Prefer doctor-reviewed report if present; otherwise ensure an ai_only report record exists.
    let report = await Report.findOne({ scanId: scan._id })
      .sort({ reviewType: -1, updatedAt: -1 })
      .lean();

    if (!report) {
      const code = `EYE-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      const created = await Report.create({
        reportCode: code,
        scanId: scan._id,
        patientId: scan.patientId,
        status: "draft",
        reviewType: "ai_only",
        furtherAssessmentRecommended: scan.predictedClass !== "NORMAL",
        summary: `AI screening class: ${scan.predictedClass} (${(scan.confidence * 100).toFixed(2)}% confidence).`,
        clinicalNotes: "",
        disclaimer: scan.disclaimer,
      });
      report = created.toObject();
    }

    let imageBuffer: Buffer | null = null;
    let imageMimeType: string | null = scan.mimeType || null;
    if (scan.gridFsFileId) {
      const file = await downloadOctImageFromGridFS(scan.gridFsFileId).catch(() => null);
      if (file) {
        imageBuffer = file.buffer;
        imageMimeType =
          file.contentType && file.contentType !== "application/octet-stream"
            ? file.contentType
            : scan.mimeType || null;
      }
    }

    const pdfBytes = await generateEyeDocReportPdf({
      reportCode: report.reportCode,
      scanId: String(scan._id),
      patientName: patientProfile?.fullName || "EyeDoc Patient",
      patientId: scan.patientId,
      patientAge: typeof patientProfile?.age === "number" ? patientProfile.age : null,
      patientGender: patientProfile?.gender || null,
      fileName: scan.fileName,
      screeningDate: scan.createdAt ? new Date(scan.createdAt) : new Date(),
      modelName: scan.modelName || "MobileNetV3Large",
      modelVersion: scan.modelVersion || "1.0.0",
      predictedClass: scan.predictedClass,
      topClass: scan.topClass,
      confidence: scan.confidence,
      probabilities: scan.probabilities || null,
      reviewType: report.reviewType === "doctor_reviewed" ? "doctor_reviewed" : "ai_only",
      reviewedByName: report.reviewedByName,
      reviewedAt: report.reviewedAt ? new Date(report.reviewedAt) : null,
      furtherAssessmentRecommended: report.furtherAssessmentRecommended,
      clinicalNotes: report.clinicalNotes,
      disclaimer: report.disclaimer,
      imageBuffer,
      imageMimeType,
    });

    const safeFileName = `EyeDoc_Report_${report.reportCode}.pdf`;
    return new NextResponse(new Uint8Array(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${safeFileName}"`,
        "Content-Length": String(pdfBytes.byteLength),
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("PDF generation failed:", error);
    return NextResponse.json({ error: "Could not generate PDF report." }, { status: 500 });
  }
}
