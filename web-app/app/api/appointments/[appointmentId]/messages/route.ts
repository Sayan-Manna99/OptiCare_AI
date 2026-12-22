import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { connectToDB } from "@/lib/db/mongoose";
import { Appointment, Message, Notification } from "@/lib/models";

export const dynamic = "force-dynamic";

const MessageBodySchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Message cannot be empty.")
    .max(2000, "Message must be at most 2000 characters."),
});

// Lightweight in-memory per-user rate limiter (20 messages / 10s window)
const rateBuckets = new Map<string, number[]>();
function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const windowMs = 10_000;
  const maxPerWindow = 20;
  const recent = (rateBuckets.get(userId) || []).filter((t) => now - t < windowMs);
  if (recent.length >= maxPerWindow) return true;
  recent.push(now);
  rateBuckets.set(userId, recent);
  return false;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ appointmentId: string }> },
) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { appointmentId } = await context.params;
  if (!ObjectId.isValid(appointmentId)) {
    return NextResponse.json({ error: "Invalid appointment ID." }, { status: 400 });
  }

  try {
    await connectToDB();
    const appt = await Appointment.findById(appointmentId).lean();
    if (!appt) {
      return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
    }

    const isParticipant =
      appt.patientId === session.user.id || appt.doctorId === session.user.id;
    if (!isParticipant) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    // Mark messages sent by the other participant as read
    await Message.updateMany(
      {
        appointmentId: appt._id,
        senderId: { $ne: session.user.id },
        readAt: null,
      },
      { $set: { readAt: new Date() } },
    );

    const messages = await Message.find({ appointmentId: appt._id })
      .sort({ createdAt: 1 })
      .limit(200)
      .lean();

    return NextResponse.json({
      success: true,
      messages: messages.map((m) => ({
        id: String(m._id),
        senderId: m.senderId,
        senderRole: m.senderRole,
        body: m.body,
        readAt: m.readAt ? new Date(m.readAt).toISOString() : null,
        createdAt: m.createdAt ? new Date(m.createdAt).toISOString() : new Date().toISOString(),
      })),
    });
  } catch (error) {
    console.error("Failed to fetch messages:", error);
    return NextResponse.json({ error: "Could not load conversation." }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ appointmentId: string }> },
) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  if (isRateLimited(session.user.id)) {
    return NextResponse.json(
      { error: "Too many messages sent quickly. Please wait a moment." },
      { status: 429 },
    );
  }

  const { appointmentId } = await context.params;
  if (!ObjectId.isValid(appointmentId)) {
    return NextResponse.json({ error: "Invalid appointment ID." }, { status: 400 });
  }

  let rawJson: unknown;
  try {
    rawJson = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = MessageBodySchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid message." },
      { status: 400 },
    );
  }

  try {
    await connectToDB();
    const appt = await Appointment.findById(appointmentId).lean();
    if (!appt) {
      return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
    }

    const isParticipant =
      appt.patientId === session.user.id || appt.doctorId === session.user.id;
    if (!isParticipant) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const msg = await Message.create({
      appointmentId: appt._id,
      senderId: session.user.id,
      senderRole: session.user.role,
      body: parsed.data.body,
      readAt: null,
    });

    const recipientId = appt.patientId === session.user.id ? appt.doctorId : appt.patientId;
    await Notification.create({
      userId: recipientId,
      type: "new_message",
      title: "New Consultation Message",
      message: `${session.user.name}: ${parsed.data.body.slice(0, 100)}`,
      link: `/consultations/${String(appt._id)}`,
      read: false,
    });

    return NextResponse.json(
      {
        success: true,
        message: {
          id: String(msg._id),
          senderId: msg.senderId,
          senderRole: msg.senderRole,
          body: msg.body,
          readAt: null,
          createdAt: msg.createdAt ? new Date(msg.createdAt).toISOString() : new Date().toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to send message:", error);
    return NextResponse.json({ error: "Could not send message." }, { status: 500 });
  }
}
