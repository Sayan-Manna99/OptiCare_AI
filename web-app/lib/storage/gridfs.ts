import mongoose from "mongoose";
import { Readable } from "stream";
import { connectToDB } from "../db/mongoose";

const BUCKET_NAME = "oct_scans";

async function getBucket() {
  const conn = await connectToDB();
  const db = conn.connection.db;
  if (!db) {
    throw new Error("MongoDB database handle is unavailable.");
  }
  return new mongoose.mongo.GridFSBucket(db, { bucketName: BUCKET_NAME });
}

export async function uploadOctImageToGridFS(
  buffer: Buffer,
  metadata: {
    filename: string;
    contentType: string;
    ownerId: string;
  },
): Promise<string> {
  const bucket = await getBucket();
  const safeName = metadata.filename.replace(/[^\w.\-]/g, "_").slice(0, 120) || "oct_scan.png";

  return new Promise((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(safeName, {
      metadata: {
        contentType: metadata.contentType,
        ownerId: metadata.ownerId,
        uploadedAt: new Date().toISOString(),
      },
    });

    uploadStream.on("error", reject);
    uploadStream.on("finish", () => resolve(String(uploadStream.id)));

    Readable.from(buffer).pipe(uploadStream);
  });
}

export async function downloadOctImageFromGridFS(
  fileId: string,
): Promise<{ buffer: Buffer; contentType: string; filename: string } | null> {
  if (!mongoose.mongo.ObjectId.isValid(fileId)) return null;
  const bucket = await getBucket();
  const id = new mongoose.mongo.ObjectId(fileId);

  const files = await bucket.find({ _id: id }).toArray();
  if (!files || files.length === 0) return null;

  const fileDoc = files[0];
  const contentType =
    typeof fileDoc.metadata?.contentType === "string"
      ? fileDoc.metadata.contentType
      : "application/octet-stream";

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const stream = bucket.openDownloadStream(id);
    stream.on("data", (chunk: Buffer) => chunks.push(chunk));
    stream.on("error", reject);
    stream.on("end", () => {
      resolve({
        buffer: Buffer.concat(chunks),
        contentType,
        filename: fileDoc.filename || "oct_scan",
      });
    });
  });
}

export async function deleteOctImageFromGridFS(fileId: string): Promise<void> {
  if (!mongoose.mongo.ObjectId.isValid(fileId)) return;
  const bucket = await getBucket();
  await bucket.delete(new mongoose.mongo.ObjectId(fileId));
}
