import mongoose, { Schema, type Model } from "mongoose";

export type NotificationType =
  | "appointment_request"
  | "appointment_confirmed"
  | "appointment_rejected"
  | "appointment_cancelled"
  | "appointment_completed"
  | "new_message"
  | "screening_reviewed"
  | "report_available";

export interface INotification {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
  read: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: { type: String, required: true, index: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: [
        "appointment_request",
        "appointment_confirmed",
        "appointment_rejected",
        "appointment_cancelled",
        "appointment_completed",
        "new_message",
        "screening_reviewed",
        "report_available",
      ],
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, required: true, trim: true, maxlength: 400 },
    link: { type: String, required: true, trim: true, maxlength: 250 },
    read: { type: Boolean, default: false, required: true, index: true },
  },
  {
    collection: "notifications",
    timestamps: true,
  },
);

NotificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

export const Notification: Model<INotification> =
  mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", NotificationSchema);
