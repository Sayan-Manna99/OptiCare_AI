import mongoose, { Schema, type Model } from "mongoose";

export type OctPredictionClass =
  | "CNV"
  | "DME"
  | "DRUSEN"
  | "NORMAL"
  | "Uncertain Prediction"
  | "Invalid Image";

export type ScanReviewStatus = "unshared" | "pending_review" | "reviewed";

export interface IScanRecord {
  patientId: string;
  uploadedByUserId: string;
  fileName: string;
  gridFsFileId?: string;
  mimeType?: string;
  fileSizeBytes?: number;
  imageUrl?: string;
  modelName: string;
  modelVersion: string;
  mlStatus: "ok" | "uncertain";
  predictedClass: OctPredictionClass;
  topClass?: string;
  confidence: number;
  probabilities?: {
    CNV: number;
    DME: number;
    DRUSEN: number;
    NORMAL: number;
  };
  warnings: string[];
  disclaimer: string;
  // Explicit per-scan sharing: profile authorization alone does NOT expose scans.
  sharedWithDoctorIds: string[];
  reviewStatus: ScanReviewStatus;
  notes?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const ScanRecordSchema = new Schema<IScanRecord>(
  {
    patientId: { type: String, required: true, index: true, trim: true },
    uploadedByUserId: { type: String, required: true, trim: true },
    fileName: { type: String, required: true, trim: true, maxlength: 255 },
    gridFsFileId: { type: String, trim: true },
    mimeType: { type: String, trim: true, maxlength: 60 },
    fileSizeBytes: { type: Number, min: 0 },
    imageUrl: { type: String, trim: true, maxlength: 1000 },
    modelName: { type: String, required: true, default: "MobileNetV3Large", trim: true },
    modelVersion: { type: String, required: true, default: "1.0.0", trim: true },
    mlStatus: { type: String, enum: ["ok", "uncertain"], default: "ok", required: true },
    predictedClass: {
      type: String,
      required: true,
      enum: ["CNV", "DME", "DRUSEN", "NORMAL", "Uncertain Prediction", "Invalid Image"],
      index: true,
    },
    topClass: { type: String, trim: true },
    confidence: { type: Number, required: true, min: 0, max: 1 },
    probabilities: {
      CNV: { type: Number, min: 0, max: 1 },
      DME: { type: Number, min: 0, max: 1 },
      DRUSEN: { type: Number, min: 0, max: 1 },
      NORMAL: { type: Number, min: 0, max: 1 },
    },
    warnings: { type: [String], default: [] },
    disclaimer: {
      type: String,
      default:
        "This AI-assisted screening output is for informational and research support only. It is not a clinically confirmed medical diagnosis. Please consult a qualified ophthalmologist.",
    },
    sharedWithDoctorIds: { type: [String], default: [], index: true },
    reviewStatus: {
      type: String,
      enum: ["unshared", "pending_review", "reviewed"],
      default: "unshared",
      required: true,
      index: true,
    },
    notes: { type: String, trim: true, maxlength: 1000, default: "" },
  },
  {
    collection: "scan_records",
    timestamps: true,
  },
);

ScanRecordSchema.index({ patientId: 1, createdAt: -1 });
ScanRecordSchema.index({ sharedWithDoctorIds: 1, createdAt: -1 });

export const ScanRecord: Model<IScanRecord> =
  mongoose.models.ScanRecord || mongoose.model<IScanRecord>("ScanRecord", ScanRecordSchema);
