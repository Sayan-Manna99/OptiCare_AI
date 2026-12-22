import Link from "next/link";
import { Brain, Eye, Download, ScanLine } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { listDoctorSharedScans } from "@/lib/actions/scan.actions";

export const dynamic = "force-dynamic";

export default async function ScreeningsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  await requireRole(["doctor"]);
  const sp = await searchParams;
  const activeFilter =
    sp.filter === "pending" || sp.filter === "reviewed" ? sp.filter : "all";

  const result = await listDoctorSharedScans();
  const allItems = result.items || [];
  const items =
    activeFilter === "pending"
      ? allItems.filter((i) => i.reviewStatus !== "reviewed")
      : activeFilter === "reviewed"
        ? allItems.filter((i) => i.reviewStatus === "reviewed")
        : allItems;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight" style={{ color: "#F3EEE3" }}>
            {activeFilter === "reviewed"
              ? "Reviewed Screenings"
              : activeFilter === "pending"
                ? "Screening Review Queue"
                : "Shared OCT Screenings"}
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Only screenings explicitly shared with you (or uploaded by you) appear here.
          </p>
        </div>
        <Link
          href="/scan"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-bold"
          style={{ backgroundColor: "#C47C55" }}
        >
          <ScanLine className="h-4 w-4" /> New OCT Scan
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
        {[
          { key: "all", label: `All (${allItems.length})`, href: "/dashboard/screenings" },
          {
            key: "pending",
            label: `Pending Review (${allItems.filter((i) => i.reviewStatus !== "reviewed").length})`,
            href: "/dashboard/screenings?filter=pending",
          },
          {
            key: "reviewed",
            label: `Reviewed (${allItems.filter((i) => i.reviewStatus === "reviewed").length})`,
            href: "/dashboard/screenings?filter=reviewed",
          },
        ].map((tab) => (
          <Link
            key={tab.key}
            href={tab.href}
            className="px-3.5 py-2 rounded-lg border transition-colors"
            style={
              activeFilter === tab.key
                ? {
                    backgroundColor: "rgba(196,124,85,0.2)",
                    borderColor: "rgba(196,124,85,0.55)",
                    color: "#F3EEE3",
                  }
                : {
                    backgroundColor: "rgba(255,255,255,0.03)",
                    borderColor: "rgba(255,255,255,0.1)",
                    color: "#9ca3af",
                  }
            }
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="p-12 rounded-2xl bg-gray-900/40 border border-gray-800 text-center space-y-4">
          <div className="h-12 w-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-amber-300">
            <Brain className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-gray-100">No Matching OCT Scans</h2>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            {activeFilter === "reviewed"
              ? "No screenings have been marked reviewed yet."
              : "Patients must explicitly share an individual scan with your account before it appears in your review queue."}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-gray-900/40 border border-gray-800 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-gray-800 bg-gray-800/20">
                <th className="px-5 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                  Patient
                </th>
                <th className="px-5 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                  Date
                </th>
                <th className="px-5 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                  AI Prediction
                </th>
                <th className="px-5 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                  Confidence
                </th>
                <th className="px-5 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                  Review Status
                </th>
                <th className="px-5 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/50">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 py-4">
                    <p className="text-sm font-bold text-gray-200">{item.patientName}</p>
                    <p className="text-[11px] text-gray-500 truncate max-w-[160px]">
                      {item.fileName}
                    </p>
                  </td>
                  <td className="px-5 py-4 text-xs text-gray-400">
                    {new Date(item.createdAt).toLocaleString()}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                        item.predictedClass === "NORMAL"
                          ? "bg-teal-500/10 text-teal-400 border-teal-500/20"
                          : item.predictedClass === "Uncertain Prediction"
                            ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
                            : "bg-red-500/10 text-red-400 border-red-500/20"
                      }`}
                    >
                      {item.predictedClass}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-xs text-gray-300">
                    {(item.confidence * 100).toFixed(2)}%
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded border ${
                        item.reviewStatus === "reviewed"
                          ? "bg-teal-500/10 text-teal-400 border-teal-500/25"
                          : "bg-yellow-500/10 text-yellow-400 border-yellow-500/25"
                      }`}
                    >
                      {item.reviewStatus === "reviewed" ? "Reviewed" : "Pending Review"}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/dashboard/screenings/${encodeURIComponent(item.id)}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-bold"
                        style={{
                          backgroundColor: "rgba(196,124,85,0.2)",
                          borderColor: "rgba(196,124,85,0.45)",
                          color: "#F3EEE3",
                        }}
                      >
                        <Eye className="h-3.5 w-3.5" /> Review
                      </Link>
                      <a
                        href={`/api/reports/${encodeURIComponent(item.id)}/pdf`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-800 border border-gray-700 text-gray-200 text-xs font-bold hover:bg-gray-700"
                      >
                        <Download className="h-3.5 w-3.5" /> PDF
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
