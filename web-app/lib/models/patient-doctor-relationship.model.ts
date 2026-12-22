import mongoose, { Schema, type Model } from "mongoose";

export type RelationshipStatus = "active" | "revoked";
export type ConsentScopeItem = "profile" | "scans" | "reports";

export interface IPatientDoctorRelationship {
  patientId: string;
  doctorId: string;
  status: RelationshipStatus;
  consentScope: ConsentScopeItem[];
  authorizedAt: Date;
  revokedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const PatientDoctorRelationshipSchema = new Schema<IPatientDoctorRelationship>(
  {
    patientId: { type: String, required: true, index: true, trim: true },
    doctorId: { type: String, required: true, index: true, trim: true },
    status: {
      type: String,
      enum: ["active", "revoked"],
      default: "active",
      required: true,
      index: true,
    },
    consentScope: {
      type: [String],
      enum: ["profile", "scans", "reports"],
      default: ["profile", "scans", "reports"],
    },
    authorizedAt: { type: Date, required: true, default: () => new Date() },
    revokedAt: { type: Date, default: null },
  },
  {
    collection: "patient_doctor_relationships",
    timestamps: true,
  },
);

PatientDoctorRelationshipSchema.index({ patientId: 1, doctorId: 1 }, { unique: true });

export const PatientDoctorRelationship: Model<IPatientDoctorRelationship> =
  mongoose.models.PatientDoctorRelationship ||
  mongoose.model<IPatientDoctorRelationship>(
    "PatientDoctorRelationship",
    PatientDoctorRelationshipSchema,
  );
