import mongoose, { Schema, type Model, type Types } from "mongoose";

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "rejected"
  | "cancelled"
  | "completed";

export interface IAppointment {
  patientId: string;
  doctorId: string;
  scanId?: Types.ObjectId | string | null;
  sharedScanIds: string[];
  scheduledAt: Date;
  durationMinutes: number;
  timezone: string;
  status: AppointmentStatus;
  reason: string;
  rejectionReason?: string;
  consultationNotes?: string;
  meetingRoomId?: string;
  cancelledByUserId?: string | null;
  completedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const AppointmentSchema = new Schema<IAppointment>(
  {
    patientId: { type: String, required: true, index: true, trim: true },
    doctorId: { type: String, required: true, index: true, trim: true },
    scanId: { type: Schema.Types.ObjectId, ref: "ScanRecord", default: null },
    sharedScanIds: { type: [String], default: [] },
    scheduledAt: { type: Date, required: true, index: true },
    durationMinutes: { type: Number, default: 30, min: 15, max: 120 },
    timezone: { type: String, default: "Asia/Kolkata", trim: true, maxlength: 64 },
    status: {
      type: String,
      enum: ["pending", "confirmed", "rejected", "cancelled", "completed"],
      default: "pending",
      required: true,
      index: true,
    },
    reason: { type: String, trim: true, maxlength: 500, default: "" },
    rejectionReason: { type: String, trim: true, maxlength: 500, default: "" },
    consultationNotes: { type: String, trim: true, maxlength: 2000, default: "" },
    meetingRoomId: { type: String, trim: true, maxlength: 120 },
    cancelledByUserId: { type: String, trim: true, default: null },
    completedAt: { type: Date, default: null },
  },
  {
    collection: "appointments",
    timestamps: true,
  },
);

// Prevent double booking at the database layer for active (pending/confirmed) slots.
AppointmentSchema.index(
  { doctorId: 1, scheduledAt: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ["pending", "confirmed"] } },
  },
);
AppointmentSchema.index({ patientId: 1, scheduledAt: -1 });

export const Appointment: Model<IAppointment> =
  mongoose.models.Appointment || mongoose.model<IAppointment>("Appointment", AppointmentSchema);
