import Link from "next/link";
import { ArrowLeft, ShieldAlert, CalendarClock, Brain, Download } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import { getAppointmentDetailAuthorized } from "@/lib/actions/consultation.actions";
import ConsultationActions from "./consultation-actions";
import ChatPanel from "./chat-panel";
import VideoPanel from "./video-panel";

export const dynamic = "force-dynamic";

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-yellow-500/10 border-yellow-500/30 text-yellow-300",
  confirmed: "bg-teal-500/10 border-teal-500/30 text-teal-300",
  completed: "bg-blue-500/10 border-blue-500/30 text-blue-300",
  rejected: "bg-red-500/10 border-red-500/30 text-red-300",
  cancelled: "bg-gray-700/30 border-gray-600/40 text-gray-400",
};

export default async function ConsultationRoomPage({
  params,
}: {
  params: Promise<{ appointmentId: string }>;
}) {
  const session = await requireAuth();
  const { appointmentId } = await params;
  const result = await getAppointmentDetailAuthorized(appointmentId);

  const backHref =
    session.user.role === "doctor" ? "/dashboard/consultations" : "/patient-portal/consultations";

  if (!result.success || !result.appointment) {
    return (
      <div className="max-w-3xl space-y-6">
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Consultations
        </Link>
        <div className="p-8 rounded-2xl bg-red-500/5 border border-red-500/25 space-y-2">
          <div className="flex items-center gap-2 text-red-400 font-bold">
            <ShieldAlert className="h-5 w-5" />
            <span>{result.forbidden ? "Access Denied" : "Consultation Unavailable"}</span>
          </div>
          <p className="text-sm text-gray-400">
            {result.message || "You are not authorized to access this consultation."}
          </p>
        </div>
      </div>
    );
  }

  const appt = result.appointment;

  return (
    <div className="max-w-6xl space-y-6 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Consultations
        </Link>
        <span
          className={`px-3 py-1 rounded-full border text-xs font-bold uppercase ${
            STATUS_BADGE[appt.status] || STATUS_BADGE.pending
          }`}
        >
          Status: {appt.status}
        </span>
      </div>

      {/* Header Metadata */}
      <div className="p-6 rounded-2xl bg-gray-900/50 border border-gray-800 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-blue-400">
              Private Consultation Room
            </p>
            <h1 className="text-2xl font-black text-gray-100 mt-1">
              {session.user.role === "doctor" ? appt.patientName : appt.doctorName}
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">
              {session.user.role === "doctor"
                ? `Doctor: ${appt.doctorName}`
                : `${appt.doctorSpecialization} • ${appt.doctorClinic}`}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-300 bg-gray-950 border border-gray-800 px-3.5 py-2 rounded-xl">
            <CalendarClock className="h-4 w-4 text-blue-400" />
            <span>
              {new Date(appt.scheduledAt).toLocaleString()} ({appt.durationMinutes} min,{" "}
              {appt.timezone})
            </span>
          </div>
        </div>
        <p className="text-sm text-gray-300">
          <strong className="text-gray-400">Reason:</strong> {appt.reason}
        </p>
        {appt.rejectionReason ? (
          <p className="text-xs text-red-300 bg-red-500/5 border border-red-500/20 rounded-xl px-3 py-2">
            <strong>Decline note:</strong> {appt.rejectionReason}
          </p>
        ) : null}
      </div>

      {/* Status Actions + Doctor Consultation Notes */}
      <ConsultationActions
        appointmentId={appt.id}
        status={appt.status}
        viewerRole={session.user.role}
        initialNotes={appt.consultationNotes}
      />

      {/* Video Consultation + Chat Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <VideoPanel appointmentId={appt.id} status={appt.status} />
        <ChatPanel appointmentId={appt.id} viewerId={session.user.id} />
      </div>

      {/* Explicitly Shared Retinal Scans */}
      <div className="p-6 rounded-2xl bg-gray-900/50 border border-gray-800 space-y-4">
        <div className="flex items-center gap-2 text-gray-100 font-bold text-base">
          <Brain className="h-5 w-5 text-purple-400" />
          Explicitly Shared Retinal OCT Scans ({appt.sharedScans.length})
        </div>
        {appt.sharedScans.length === 0 ? (
          <p className="text-xs text-gray-500">
            No scans were explicitly shared with this consultation. Booking an appointment never
            exposes unshared historical scans.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {appt.sharedScans.map((s) => (
              <div
                key={s.id}
                className="p-4 rounded-xl bg-gray-950 border border-gray-800 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-100">
                    {s.predictedClass}{" "}
                    <span className="text-xs font-normal text-gray-400">
                      ({(s.confidence * 100).toFixed(1)}%)
                    </span>
                  </p>
                  <p className="text-[11px] text-gray-500 truncate">
                    {s.fileName} • {s.reviewStatus === "reviewed" ? "Doctor-Reviewed" : "AI-Only"}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={
                      session.user.role === "doctor"
                        ? `/dashboard/screenings/${encodeURIComponent(s.id)}`
                        : `/result/${encodeURIComponent(s.id)}`
                    }
                    className="px-3 py-1.5 rounded-lg bg-blue-600/15 border border-blue-600/30 text-blue-300 text-xs font-bold"
                  >
                    Open
                  </Link>
                  <a
                    href={`/api/reports/${encodeURIComponent(s.id)}/pdf`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-800 border border-gray-700 text-gray-200 text-xs font-bold"
                  >
                    <Download className="h-3.5 w-3.5" /> PDF
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
