import Link from "next/link";
import { ArrowLeft, CalendarClock, MessageSquare, Stethoscope } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { listMyAppointments } from "@/lib/actions/consultation.actions";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-yellow-500/10 border-yellow-500/30 text-yellow-300",
  confirmed: "bg-teal-500/10 border-teal-500/30 text-teal-300",
  completed: "bg-blue-500/10 border-blue-500/30 text-blue-300",
  rejected: "bg-red-500/10 border-red-500/30 text-red-300",
  cancelled: "bg-gray-700/30 border-gray-600/40 text-gray-400",
};

export default async function PatientConsultationsPage() {
  await requireRole(["patient"]);
  const result = await listMyAppointments();
  const items = result.items || [];

  const upcoming = items.filter((a) => ["pending", "confirmed"].includes(a.status));
  const history = items.filter((a) => ["completed", "rejected", "cancelled"].includes(a.status));

  return (
    <div className="space-y-8 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/patient-portal"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Patient Portal
        </Link>
        <Link
          href="/patient-portal/doctors"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold"
        >
          <Stethoscope className="h-4 w-4" /> Book Consultation
        </Link>
      </div>

      <div>
        <h1 className="text-3xl font-black text-gray-100 tracking-tight">My Consultations</h1>
        <p className="text-sm text-gray-400 mt-1">
          Real appointment requests, confirmed consultations, private chat, and consultation
          history from MongoDB.
        </p>
      </div>

      {/* Upcoming */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-gray-200">
          Upcoming &amp; Pending ({upcoming.length})
        </h2>
        {upcoming.length === 0 ? (
          <div className="p-8 rounded-2xl bg-gray-900/40 border border-gray-800 text-sm text-gray-500">
            No upcoming consultations. Visit the{" "}
            <Link href="/patient-portal/doctors" className="text-blue-400 hover:underline">
              Doctor Directory
            </Link>{" "}
            to request an appointment.
          </div>
        ) : (
          <div className="space-y-3">
            {upcoming.map((a) => (
              <div
                key={a.id}
                className="p-5 rounded-2xl bg-gray-900/40 border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-bold text-gray-100">{a.doctorName}</p>
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${
                        STATUS_STYLES[a.status] || STATUS_STYLES.pending
                      }`}
                    >
                      {a.status}
                    </span>
                    {a.unreadCount > 0 ? (
                      <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                        {a.unreadCount} unread
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-gray-400">
                    {a.doctorSpecialization} · {new Date(a.scheduledAt).toLocaleString()} (
                    {a.durationMinutes} min, {a.timezone})
                  </p>
                  <p className="text-xs text-gray-500 line-clamp-1">Reason: {a.reason}</p>
                </div>

                <Link
                  href={`/consultations/${encodeURIComponent(a.id)}`}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shrink-0"
                >
                  <MessageSquare className="h-4 w-4" /> Open Consultation
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* History */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-gray-200">History ({history.length})</h2>
        {history.length === 0 ? (
          <div className="p-8 rounded-2xl bg-gray-900/40 border border-gray-800 text-sm text-gray-500 flex items-center gap-2">
            <CalendarClock className="h-4 w-4" /> No past consultations yet.
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((a) => (
              <div
                key={a.id}
                className="p-5 rounded-2xl bg-gray-900/30 border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-gray-200">{a.doctorName}</p>
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${
                        STATUS_STYLES[a.status] || STATUS_STYLES.cancelled
                      }`}
                    >
                      {a.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    {new Date(a.scheduledAt).toLocaleString()} · {a.sharedScanCount} shared scan(s)
                  </p>
                </div>
                <Link
                  href={`/consultations/${encodeURIComponent(a.id)}`}
                  className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-gray-800 border border-gray-700 text-gray-200 text-xs font-bold hover:bg-gray-700 shrink-0"
                >
                  View Record
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
