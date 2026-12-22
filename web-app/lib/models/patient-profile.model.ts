import mongoose, { Schema, type Model } from "mongoose";

export type GenderOption = "Male" | "Female" | "Other" | "Prefer not to say";

export interface IPatientProfile {
  userId: string;
  fullName: string;
  age?: number;
  gender?: GenderOption;
  phone?: string;
  address?: string;
  emergencyContact?: string;
  medicalNotes?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const PatientProfileSchema = new Schema<IPatientProfile>(
  {
    userId: { type: String, required: true, unique: true, index: true, trim: true },
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    age: { type: Number, min: 0, max: 130 },
    gender: {
      type: String,
      enum: ["Male", "Female", "Other", "Prefer not to say"],
    },
    phone: { type: String, trim: true, maxlength: 30 },
    address: { type: String, trim: true, maxlength: 250 },
    emergencyContact: { type: String, trim: true, maxlength: 120 },
    medicalNotes: { type: String, trim: true, maxlength: 1000 },
  },
  {
    collection: "patient_profiles",
    timestamps: true,
  },
);

export const PatientProfile: Model<IPatientProfile> =
  mongoose.models.PatientProfile ||
  mongoose.model<IPatientProfile>("PatientProfile", PatientProfileSchema);
