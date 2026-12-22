import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getServerSession } from "@/lib/auth/session";
import { connectToDB } from "@/lib/db/mongoose";
import { ScanRecord } from "@/lib/models";
import { downloadOctImageFromGridFS } from "@/lib/storage/gridfs";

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
    if (!scan || !scan.gridFsFileId) {
      return NextResponse.json({ error: "Scan image not found." }, { status: 404 });
    }

    // Strict record-level authorization:
    //   - Patient: own scan only
    //   - Doctor: uploaded by doctor OR explicitly shared in sharedWithDoctorIds
    const isOwner = scan.patientId === session.user.id;
    const isAuthorizedDoctor =
      session.user.role === "doctor" &&
      (scan.uploadedByUserId === session.user.id ||
        scan.sharedWithDoctorIds.includes(session.user.id));

    if (!isOwner && !isAuthorizedDoctor) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const file = await downloadOctImageFromGridFS(scan.gridFsFileId);
    if (!file) {
      return NextResponse.json({ error: "Stored image missing." }, { status: 404 });
    }

    return new NextResponse(new Uint8Array(file.buffer), {
      status: 200,
      headers: {
        "Content-Type": file.contentType,
        "Content-Length": String(file.buffer.length),
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Failed to serve scan image:", error);
    return NextResponse.json({ error: "Failed to retrieve image." }, { status: 500 });
  }
}
