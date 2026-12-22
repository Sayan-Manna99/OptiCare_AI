import Link from "next/link";
import {
  ShieldCheck,
  ScanLine,
  FileText,
  Brain,
  CalendarClock,
  MessageSquare,
  Bell,
  Stethoscope,
  ArrowUpRight,
  History,
  Download,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getPatientDashboardData } from "@/lib/actions/dashboard.actions";

export const dynamic = "force-dynamic";

export default async function PatientPortalPage() {
  const session = await requireRole(["patient"]);
  const result = await getPatientDashboardData();
  const data = result.success ? result.data : null;
  const counts = data?.counts || {
    authorizedDoctors: 0,
    scans: 0,
    reviewedScans: 0,
    reports: 0,
    appointments: 0,
    unreadMessages: 0,
    unreadNotifications: 0,
  };

  return (
    <div className="space-y-7 pb-12">
      {/* Primary Welcome & Action Hero */}
      <div
        className="rounded-2xl border p-7 md:p-10 space-y-5"
        style={{
          background: "linear-gradient(135deg, rgba(18,60,58,0.96) 0%, rgba(36,107,98,0.5) 100%)",
          borderColor: "rgba(243,238,227,0.16)",
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" style={{ color: "#F3EEE3" }} />
            <p
              className="text-[11px] font-bold uppercase tracking-[0.16em]"
              style={{ color: "#F3EEE3" }}
            >
              Patient Dashboard • {session.user.email}
            </p>
          </div>
          {counts.unreadNotifications > 0 ? (
            <Link
              href="/notifications"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: "#C47C55" }}
            >
              <Bell className="h-3.5 w-3.5" /> {counts.unreadNotifications} Unread Notification
              {counts.unreadNotifications === 1 ? "" : "s"}
            </Link>
          ) : null}
        </div>

        <h1 className="text-3xl md:text-4xl font-black tracking-tight" style={{ color: "#F3EEE3" }}>
          Welcome, {data?.fullName || session.user.name}
        </h1>
        <p className="text-sm md:text-base max-w-2xl leading-relaxed" style={{ color: "rgba(243,238,227,0.82)" }}>
          Upload grayscale retinal OCT scans, download screening or doctor-reviewed PDF reports,
          control sharing permissions, and manage appointments and consultations.
        </p>

        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            href="/scan"
            className="px-6 py-3 rounded-xl font-bold transition-opacity hover:opacity-95 shadow-lg flex items-center gap-2 text-sm"
            style={{ backgroundColor: "#F3EEE3", color: "#123C3A" }}
          >
            <ScanLine className="h-4 w-4" /> Start New Screening
          </Link>
          <Link
            href="/patient-portal/scans?view=reports"
            className="px-5 py-3 rounded-xl border font-bold hover:bg-white/10 transition-all flex items-center gap-2 text-sm"
            style={{
              backgroundColor: "rgba(243,238,227,0.08)",
              borderColor: "rgba(243,238,227,0.24)",
              color: "#F3EEE3",
            }}
          >
            <FileText className="h-4 w-4" /> Medical Reports
          </Link>
          <Link
            href="/patient-portal/doctors"
            className="px-5 py-3 rounded-xl font-bold transition-opacity hover:opacity-95 flex items-center gap-2 text-sm text-white"
            style={{ backgroundColor: "#C47C55" }}
          >
            <Stethoscope className="h-4 w-4" /> Find Doctors
          </Link>
        </div>
      </div>

      {/* Real Database Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/patient-portal/scans"
          className="p-5 rounded-xl bg-gray-900/50 border border-gray-800 hover:border-teal-500/40 transition-colors space-y-1.5 block"
        >
          <Brain className="h-4 w-4 text-teal-400" />
          <p className="text-3xl font-black text-gray-100">{counts.scans}</p>
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
            Screening Records
          </p>
        </Link>
        <Link
          href="/patient-portal/scans?view=reports"
          className="p-5 rounded-xl bg-gray-900/50 border border-gray-800 hover:border-teal-500/40 transition-colors space-y-1.5 block"
        >
          <FileText className="h-4 w-4 text-teal-300" />
          <p className="text-3xl font-black text-gray-100">{counts.reports}</p>
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
            Medical Reports
          </p>
        </Link>
        <Link
          href="/patient-portal/consultations?view=appointments"
          className="p-5 rounded-xl bg-gray-900/50 border border-gray-800 hover:border-amber-500/40 transition-colors space-y-1.5 block"
        >
          <CalendarClock className="h-4 w-4" style={{ color: "#C47C55" }} />
          <p className="text-3xl font-black text-gray-100">{counts.appointments}</p>
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
            Appointments
          </p>
        </Link>
        <Link
          href="/patient-portal/consultations"
          className="p-5 rounded-xl bg-gray-900/50 border border-gray-800 hover:border-amber-500/40 transition-colors space-y-1.5 block"
        >
          <MessageSquare className="h-4 w-4" style={{ color: "#C47C55" }} />
          <p className="text-3xl font-black text-gray-100">{counts.unreadMessages}</p>
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
            Unread Messages
          </p>
        </Link>
      </div>

      {/* Two-Column Activity: Recent Screenings + Upcoming Appointments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-gray-900/50 border border-gray-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-100 flex items-center gap-2">
              <History className="h-4 w-4 text-teal-400" /> Recent Screenings
            </h2>
            <Link
              href="/patient-portal/scans"
              className="text-xs font-bold hover:underline"
              style={{ color: "#F3EEE3" }}
            >
              View All
            </Link>
          </div>

          {!data || data.recentScans.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <p className="text-sm text-gray-400">No saved OCT screenings yet.</p>
              <Link
                href="/scan"
                className="inline-flex items-center gap-1 text-xs font-bold underline"
                style={{ color: "#C47C55" }}
              >
                Start your first screening <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-800/60">
              {data.recentScans.map((s) => (
                <div
                  key={s.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-100">
                      {s.predictedClass}{" "}
                      <span className="text-xs font-normal text-gray-400">
                        ({(s.confidence * 100).toFixed(1)}%)
                      </span>
                    </p>
                    <p className="text-[11px] text-gray-500 truncate">
                      {s.fileName} • {new Date(s.createdAt).toLocaleDateString()} •{" "}
                      {s.reviewStatus === "reviewed" ? "Doctor-Reviewed" : "AI-Only"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/result/${encodeURIComponent(s.id)}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold"
                      style={{
                        backgroundColor: "rgba(36,107,98,0.2)",
                        borderColor: "rgba(36,107,98,0.5)",
                        color: "#F3EEE3",
                      }}
                    >
                      Result <ArrowUpRight className="h-3 w-3" />
                    </Link>
                    <a
                      href={`/api/reports/${encodeURIComponent(s.id)}/pdf`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-800 border border-gray-700 text-gray-200 text-xs font-bold"
                    >
                      <Download className="h-3 w-3" /> PDF
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 rounded-2xl bg-gray-900/50 border border-gray-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-100 flex items-center gap-2">
              <CalendarClock className="h-4 w-4" style={{ color: "#C47C55" }} /> Upcoming Appointments
            </h2>
            <Link
              href="/patient-portal/consultations"
              className="text-xs font-bold hover:underline"
              style={{ color: "#F3EEE3" }}
            >
              Manage
            </Link>
          </div>

          {!data || data.upcomingAppointments.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <p className="text-sm text-gray-400">No upcoming appointments scheduled.</p>
              <Link
                href="/patient-portal/doctors"
                className="inline-flex items-center gap-1 text-xs font-bold underline"
                style={{ color: "#C47C55" }}
              >
                Find a doctor to book <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-800/60">
              {data.upcomingAppointments.map((a) => (
                <Link
                  key={a.id}
                  href={`/consultations/${encodeURIComponent(a.id)}`}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-white/[0.02] px-2 -mx-2 rounded-xl"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-100 truncate">{a.doctorName}</p>
                    <p className="text-[11px] text-gray-500">
                      {new Date(a.scheduledAt).toLocaleString()} •{" "}
                      <span className="uppercase font-semibold">{a.status}</span>
                    </p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-gray-500 shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="p-4 rounded-xl bg-yellow-400/5 border border-yellow-400/20 text-xs text-yellow-200/80 leading-relaxed">
        <strong>Clinical Screening Disclaimer:</strong> EyeDoc provides AI-assisted retinal OCT
        screening support for academic and informational purposes only. It is not a clinically
        confirmed diagnosis or prescription. Always consult a qualified ophthalmologist.
      </div>
    </div>
  );
}
