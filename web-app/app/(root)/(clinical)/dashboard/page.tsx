import Link from "next/link";
import {
  Plus,
  Brain,
  Users,
  FileText,
  Clock,
  CheckCircle2,
  Settings,
  ShieldAlert,
  ArrowUpRight,
} from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getDoctorDashboardData } from "@/lib/actions/dashboard.actions";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await requireRole(["doctor"]);
  const result = await getDoctorDashboardData();
  const data = result.success ? result.data : null;

  const verificationLabel =
    data?.verificationStatus === "verified"
      ? "Verified"
      : data?.verificationStatus === "pending"
        ? "Pending Review"
        : "Unverified (Self-Entered)";

  const counts = data?.counts || {
    authorizedPatients: 0,
    scans: 0,
    pendingReviews: 0,
    completedReviews: 0,
    reports: 0,
    appointments: 0,
    unreadMessages: 0,
    unreadNotifications: 0,
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p
            className="text-[11px] font-bold uppercase tracking-widest"
            style={{ color: "#C47C55" }}
          >
            Doctor Dashboard
          </p>
          <h1 className="text-3xl font-black tracking-tight mt-1" style={{ color: "#F3EEE3" }}>
            Welcome, {data?.doctorName || session.user.name}
          </h1>
          <p className="text-sm mt-1" style={{ color: "rgba(243,238,227,0.7)" }}>
            {data?.specialization
              ? `${data.specialization}${data.hospitalOrClinic ? ` • ${data.hospitalOrClinic}` : ""}`
              : session.user.email}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/settings"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-bold transition-all hover:bg-white/10"
            style={{
              backgroundColor: "rgba(18,60,58,0.7)",
              borderColor: "rgba(243,238,227,0.2)",
              color: "#F3EEE3",
            }}
          >
            <Settings className="h-4 w-4" /> Edit Profile
          </Link>
          <Link
            href="/scan"
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-bold transition-opacity hover:opacity-95 shadow-lg"
            style={{ backgroundColor: "#C47C55" }}
          >
            <Plus className="h-4 w-4" /> New OCT Scan
          </Link>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl bg-yellow-500/10 border border-yellow-500/25 px-4 py-3 text-xs text-yellow-200/90">
        <ShieldAlert className="h-4 w-4 text-yellow-400 shrink-0 mt-0.5" />
        <p>
          Account Status: <strong>{verificationLabel}</strong>. Self-entered qualifications are not
          independently verified credentials.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          { label: "Authorized Patients", value: counts.authorizedPatients, icon: Users, color: "text-teal-300", href: "/dashboard/patients" },
          { label: "Pending Reviews", value: counts.pendingReviews, icon: Clock, color: "text-amber-300", href: "/dashboard/screenings?filter=pending" },
          { label: "Reviewed Scans", value: counts.completedReviews, icon: CheckCircle2, color: "text-teal-400", href: "/dashboard/screenings?filter=reviewed" },
          { label: "Medical Reports", value: counts.reports, icon: FileText, color: "text-cyan-300", href: "/dashboard/reports" },
          { label: "Active Appointments", value: counts.appointments, icon: Brain, color: "text-amber-200", href: "/dashboard/consultations" },
          { label: "Unread Messages", value: counts.unreadMessages, icon: ShieldAlert, color: "text-orange-300", href: "/dashboard/consultations" },
        ].map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="p-4 rounded-xl bg-gray-900/50 border border-gray-800 hover:border-amber-500/35 transition-colors space-y-1.5 block"
          >
            <div className={`p-2 rounded-lg bg-white/5 border border-white/10 w-fit ${card.color}`}>
              <card.icon className="h-4 w-4" />
            </div>
            <p className="text-2xl font-black text-gray-100">{card.value}</p>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider leading-tight">
              {card.label}
            </p>
          </Link>
        ))}
      </div>

      {/* Upcoming Appointments Row */}
      <div className="p-6 rounded-2xl bg-gray-900/50 border border-gray-800 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-gray-100">Upcoming Appointments</h2>
          <Link
            href="/dashboard/consultations"
            className="text-xs font-bold hover:underline"
            style={{ color: "#C47C55" }}
          >
            Manage Appointments
          </Link>
        </div>
        {!data || data.upcomingAppointments.length === 0 ? (
          <p className="text-sm text-gray-500">No pending or confirmed appointments yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.upcomingAppointments.map((a) => (
              <Link
                key={a.id}
                href={`/consultations/${encodeURIComponent(a.id)}`}
                className="p-3.5 rounded-xl bg-white/[0.02] border border-gray-800 hover:border-amber-500/35 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-100 truncate">{a.patientName}</p>
                  <p className="text-[11px] text-gray-400">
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-gray-900/40 border border-gray-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-100">Recent Shared Screenings</h2>
            <Link
              href="/dashboard/screenings"
              className="text-xs font-bold text-blue-400 hover:text-blue-300"
            >
              Open Queue
            </Link>
          </div>

          {!data || data.recentScans.length === 0 ? (
            <p className="text-sm text-gray-500 py-4">
              No screenings have been shared with you yet.
            </p>
          ) : (
            <div className="divide-y divide-gray-800/60">
              {data.recentScans.map((s) => (
                <Link
                  key={s.id}
                  href={`/dashboard/screenings/${encodeURIComponent(s.id)}`}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-white/[0.02] px-2 -mx-2 rounded-xl"
                >
                  <div>
                    <p className="text-sm font-bold text-gray-200">{s.predictedClass}</p>
                    <p className="text-[11px] text-gray-500">
                      {s.fileName} • {(s.confidence * 100).toFixed(1)}% •{" "}
                      {s.reviewStatus === "reviewed" ? "Reviewed" : "Pending Review"}
                    </p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-gray-500" />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 rounded-2xl bg-gray-900/40 border border-gray-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-100">Recently Authorized Patients</h2>
            <Link
              href="/dashboard/patients"
              className="text-xs font-bold text-blue-400 hover:text-blue-300"
            >
              View Directory
            </Link>
          </div>

          {!data || data.recentAuthorizedPatients.length === 0 ? (
            <p className="text-sm text-gray-500 py-4">
              No patients have authorized profile sharing yet.
            </p>
          ) : (
            <div className="divide-y divide-gray-800/60">
              {data.recentAuthorizedPatients.map((p) => (
                <Link
                  key={p.userId}
                  href={`/dashboard/patients/${encodeURIComponent(p.userId)}`}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-white/[0.02] px-2 -mx-2 rounded-xl"
                >
                  <div>
                    <p className="text-sm font-bold text-gray-200">{p.fullName}</p>
                    <p className="text-[11px] text-gray-500">
                      {p.age !== null ? `${p.age}y` : "Age unset"} • Authorized{" "}
                      {new Date(p.authorizedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-gray-500" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
