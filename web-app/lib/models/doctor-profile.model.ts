import mongoose, { Schema, type Model } from "mongoose";

export type DoctorVerificationStatus = "unverified" | "pending" | "verified";

export interface IAvailabilitySchedule {
  days: string[];
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  timezone: string;
}

export interface IDoctorProfile {
  userId: string;
  fullName: string;
  email: string;
  specialization: string;
  qualifications: string;
  experienceYears: number;
  hospitalOrClinic: string;
  consultationAvailability: string;
  availabilitySchedule?: IAvailabilitySchedule;
  bio: string;
  // Server-controlled only: doctors cannot mark themselves as verified.
  verificationStatus: DoctorVerificationStatus;
  createdAt?: Date;
  updatedAt?: Date;
}

const AvailabilityScheduleSchema = new Schema<IAvailabilitySchedule>(
  {
    days: {
      type: [String],
      enum: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      default: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    },
    startTime: { type: String, default: "10:00", trim: true },
    endTime: { type: String, default: "16:00", trim: true },
    slotDurationMinutes: { type: Number, enum: [15, 20, 30, 45, 60], default: 30 },
    timezone: { type: String, default: "Asia/Kolkata", trim: true, maxlength: 64 },
  },
  { _id: false },
);

const DoctorProfileSchema = new Schema<IDoctorProfile>(
  {
    userId: { type: String, required: true, unique: true, index: true, trim: true },
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    specialization: { type: String, required: true, trim: true, maxlength: 120 },
    qualifications: { type: String, required: true, trim: true, maxlength: 200 },
    experienceYears: { type: Number, required: true, min: 0, max: 80 },
    hospitalOrClinic: { type: String, required: true, trim: true, maxlength: 160 },
    consultationAvailability: { type: String, required: true, trim: true, maxlength: 200 },
    availabilitySchedule: {
      type: AvailabilityScheduleSchema,
      default: () => ({
        days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
        startTime: "10:00",
        endTime: "16:00",
        slotDurationMinutes: 30,
        timezone: "Asia/Kolkata",
      }),
    },
    bio: { type: String, trim: true, maxlength: 1000, default: "" },
    verificationStatus: {
      type: String,
      enum: ["unverified", "pending", "verified"],
      default: "unverified",
      required: true,
    },
  },
  {
    collection: "doctor_profiles",
    timestamps: true,
  },
);

export const DoctorProfile: Model<IDoctorProfile> =
  mongoose.models.DoctorProfile ||
  mongoose.model<IDoctorProfile>("DoctorProfile", DoctorProfileSchema);
