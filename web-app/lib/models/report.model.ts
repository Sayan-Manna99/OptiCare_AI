import mongoose, { Schema, type Model, type Types } from "mongoose";

export type ReportStatus = "draft" | "reviewed" | "finalized";
export type ReportReviewType = "ai_only" | "doctor_reviewed";

export interface IReport {
  reportCode: string;
  scanId: Types.ObjectId | string;
  patientId: string;
  doctorId?: string;
  reviewedByName?: string;
  status: ReportStatus;
  reviewType: ReportReviewType;
  furtherAssessmentRecommended: boolean;
  summary: string;
  clinicalNotes: string;
  disclaimer: string;
  pdfUrl?: string;
  reviewedAt?: Date | null;
  finalizedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const ReportSchema = new Schema<IReport>(
  {
    reportCode: { type: String, required: true, unique: true, index: true, trim: true },
    scanId: { type: Schema.Types.ObjectId, ref: "ScanRecord", required: true, index: true },
    patientId: { type: String, required: true, index: true, trim: true },
    doctorId: { type: String, index: true, trim: true },
    reviewedByName: { type: String, trim: true, maxlength: 120 },
    status: {
      type: String,
      enum: ["draft", "reviewed", "finalized"],
      default: "draft",
      required: true,
    },
    reviewType: {
      type: String,
      enum: ["ai_only", "doctor_reviewed"],
      default: "ai_only",
      required: true,
      index: true,
    },
    furtherAssessmentRecommended: { type: Boolean, default: false, required: true },
    summary: { type: String, trim: true, maxlength: 1000, default: "" },
    clinicalNotes: { type: String, trim: true, maxlength: 2000, default: "" },
    disclaimer: {
      type: String,
      required: true,
      default:
        "AI-assisted screening support only. Not a clinically confirmed medical diagnosis. Always consult a qualified ophthalmologist.",
    },
    pdfUrl: { type: String, trim: true, maxlength: 1000 },
    reviewedAt: { type: Date, default: null },
    finalizedAt: { type: Date, default: null },
  },
  {
    collection: "reports",
    timestamps: true,
  },
);

ReportSchema.index({ patientId: 1, createdAt: -1 });
ReportSchema.index({ scanId: 1, reviewType: 1 });

export const Report: Model<IReport> =
  mongoose.models.Report || mongoose.model<IReport>("Report", ReportSchema);
