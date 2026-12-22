import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IMessage {
  appointmentId: Types.ObjectId | string;
  senderId: string;
  senderRole: "patient" | "doctor";
  body: string;
  readAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
      index: true,
    },
    senderId: { type: String, required: true, index: true, trim: true },
    senderRole: { type: String, enum: ["patient", "doctor"], required: true },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    readAt: { type: Date, default: null },
  },
  {
    collection: "messages",
    timestamps: true,
  },
);

MessageSchema.index({ appointmentId: 1, createdAt: 1 });

export const Message: Model<IMessage> =
  mongoose.models.Message || mongoose.model<IMessage>("Message", MessageSchema);
