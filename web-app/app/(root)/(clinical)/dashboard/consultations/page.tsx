import Link from "next/link";
import { CalendarClock, MessageSquare } from "lucide-react";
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

export default async function DoctorConsultationsPage() {
  await requireRole(["doctor"]);
  const result = await listMyAppointments();
  const items = result.items || [];

  const pending = items.filter((a) => a.status === "pending");
  const confirmed = items.filter((a) => a.status === "confirmed");
  const history = items.filter((a) => ["completed", "rejected", "cancelled"].includes(a.status));

  const todayKey = new Date().toISOString().slice(0, 10);
  const todaysCount = confirmed.filter((a) => a.scheduledAt.slice(0, 10) === todayKey).length;

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h1 className="text-3xl font-black text-gray-100 tracking-tight">Consultations</h1>
        <p className="text-gray-400 text-sm mt-1">
          Manage pending requests, confirmed consultations, private messages, and history.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-gray-900/40 border border-gray-800">
          <p className="text-[10px] font-bold uppercase tracking-widest text-yellow-400">
            Pending Requests
          </p>
          <p className="text-3xl font-black text-gray-100 mt-1">{pending.length}</p>
        </div>
        <div className="p-5 rounded-2xl bg-gray-900/40 border border-gray-800">
          <p className="text-[10px] font-bold uppercase tracking-widest text-teal-400">
            Confirmed ({todaysCount} Today)
          </p>
          <p className="text-3xl font-black text-gray-100 mt-1">{confirmed.length}</p>
        </div>
        <div className="p-5 rounded-2xl bg-gray-900/40 border border-gray-800">
          <p className="text-[10px] font-bold uppercase tracking-widest text-blue-400">
            History Records
          </p>
          <p className="text-3xl font-black text-gray-100 mt-1">{history.length}</p>
        </div>
      </div>

      {[
        { title: "Pending Appointment Requests", rows: pending },
        { title: "Confirmed Consultations", rows: confirmed },
        { title: "Consultation History", rows: history },
      ].map((section) => (
        <section key={section.title} className="space-y-3">
          <h2 className="text-lg font-bold text-gray-200">
            {section.title} ({section.rows.length})
          </h2>
          {section.rows.length === 0 ? (
            <div className="p-6 rounded-2xl bg-gray-900/40 border border-gray-800 text-sm text-gray-500 flex items-center gap-2">
              <CalendarClock className="h-4 w-4" /> None right now.
            </div>
          ) : (
            <div className="space-y-3">
              {section.rows.map((a) => (
                <div
                  key={a.id}
                  className="p-5 rounded-2xl bg-gray-900/40 border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-gray-100">{a.patientName}</p>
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
                      {new Date(a.scheduledAt).toLocaleString()} ({a.durationMinutes} min,{" "}
                      {a.timezone}) · {a.sharedScanCount} shared scan(s)
                    </p>
                    <p className="text-xs text-gray-500 line-clamp-1">Reason: {a.reason}</p>
                  </div>
                  <Link
                    href={`/consultations/${encodeURIComponent(a.id)}`}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shrink-0"
                  >
                    <MessageSquare className="h-4 w-4" /> Open Room
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
