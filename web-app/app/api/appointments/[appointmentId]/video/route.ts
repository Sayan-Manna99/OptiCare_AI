import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getServerSession } from "@/lib/auth/session";
import { connectToDB } from "@/lib/db/mongoose";
import { Appointment } from "@/lib/models";

export const dynamic = "force-dynamic";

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

    if (appt.status !== "confirmed") {
      return NextResponse.json(
        {
          configured: false,
          error: "Video consultation is only available for confirmed appointments.",
          status: appt.status,
        },
        { status: 409 },
      );
    }

    if (!appt.meetingRoomId) {
      return NextResponse.json(
        { configured: false, error: "Private meeting room has not been initialized yet." },
        { status: 409 },
      );
    }

    // Explicitly require server-configured video domain/provider so we never silently
    // push consultations to an unauthenticated public room without explicit operator opt-in.
    const jitsiDomain = (process.env.VIDEO_JITSI_DOMAIN || "").trim().replace(/^https?:\/\//, "").replace(/\/+$/, "");

    if (!jitsiDomain) {
      return NextResponse.json({
        configured: false,
        provider: "none",
        message:
          "Video provider is not configured in web-app/.env.local. Set VIDEO_JITSI_DOMAIN (for example, your self-hosted Jitsi domain or 8x8.vc JaaS app domain) to enable embedded video consultations.",
      });
    }

    const hasJaasEnv = Boolean(process.env.JAAS_APP_ID && process.env.JAAS_PRIVATE_KEY);
    return NextResponse.json({
      configured: true,
      provider: "jitsi",
      domain: jitsiDomain,
      roomName: appt.meetingRoomId,
      displayName: session.user.name,
      role: session.user.role,
      // Honest status: JWT signing is NOT yet implemented in this route, so room access relies on
      // the 192-bit CSPRNG meetingRoomId plus server-side participant authorization.
      jwtEnforced: false,
      jaasEnvDetected: hasJaasEnv,
    });
  } catch (error) {
    console.error("Video room check failed:", error);
    return NextResponse.json({ error: "Could not authorize video consultation." }, { status: 500 });
  }
}
