import { BarChart3, Users, Brain, FileText, CheckCircle2, Clock } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getDoctorDashboardData } from "@/lib/actions/dashboard.actions";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  await requireRole(["doctor"]);
  const result = await getDoctorDashboardData();
  const data = result.success ? result.data : null;
  const counts = data?.counts || {
    authorizedPatients: 0,
    scans: 0,
    pendingReviews: 0,
    completedReviews: 0,
    reports: 0,
    appointments: 0,
  };
  const distribution = data?.classDistribution || {
    CNV: 0,
    DME: 0,
    DRUSEN: 0,
    NORMAL: 0,
    "Uncertain Prediction": 0,
  };
  const totalScans = Math.max(
    1,
    Object.values(distribution).reduce((sum, v) => sum + v, 0),
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black text-gray-100 tracking-tight">Analytics</h1>
        <p className="text-gray-400 text-sm mt-1">
          Live MongoDB counts scoped strictly to your authorized screenings. No fabricated model
          accuracy or clinical performance claims are displayed.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Authorized Patients", value: counts.authorizedPatients, icon: Users, color: "text-blue-400" },
          { label: "Total Screenings", value: counts.scans, icon: Brain, color: "text-purple-400" },
          { label: "Pending Reviews", value: counts.pendingReviews, icon: Clock, color: "text-yellow-400" },
          { label: "Completed Reviews", value: counts.completedReviews, icon: CheckCircle2, color: "text-teal-400" },
          { label: "Finalized Reports", value: counts.reports, icon: FileText, color: "text-cyan-400" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="p-5 rounded-2xl bg-gray-900/40 border border-gray-800 space-y-2"
          >
            <div className={`p-2 rounded-xl bg-white/5 border border-white/10 w-fit ${stat.color}`}>
              <stat.icon className="h-4 w-4" />
            </div>
            <p className="text-3xl font-black text-gray-100">{stat.value}</p>
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      <div className="p-8 rounded-3xl bg-gray-900/40 border border-gray-800 space-y-6">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="h-5 w-5 text-blue-400" />
          <h2 className="text-xl font-bold text-gray-100">
            Real Classification Distribution (Shared Scans)
          </h2>
        </div>

        {counts.scans === 0 ? (
          <p className="text-sm text-gray-500">
            No shared scans have been saved yet. Distribution bars will update automatically from
            MongoDB as real screenings are recorded.
          </p>
        ) : (
          <div className="space-y-4">
            {Object.entries(distribution).map(([label, count]) => {
              const pct = (count / totalScans) * 100;
              return (
                <div key={label} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-gray-300">{label}</span>
                    <span className="text-gray-400">
                      {count} scan{count === 1 ? "" : "s"} ({pct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-gray-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        label === "NORMAL"
                          ? "bg-teal-500"
                          : label === "Uncertain Prediction"
                            ? "bg-yellow-500"
                            : "bg-blue-500"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="p-5 rounded-2xl bg-yellow-500/5 border border-yellow-500/20 text-xs text-yellow-200/80">
        <strong>Model Accuracy Status:</strong> Unavailable — no independent labeled held-out OCT
        test dataset is present in the repository. Run{" "}
        <code>ml-service/evaluate_model.py --test-dir &lt;path&gt;</code> once a verified dataset is
        available.
      </div>
    </div>
  );
}
