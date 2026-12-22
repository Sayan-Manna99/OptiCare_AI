import Link from "next/link";
import { ArrowLeft, ScanLine, FileText, History } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { listOwnScans } from "@/lib/actions/scan.actions";
import ScanHistoryClient from "./scan-history-client";

export const dynamic = "force-dynamic";

export default async function PatientScansPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  await requireRole(["patient"]);
  const sp = await searchParams;
  const isReportsView = sp.view === "reports";
  const initial = await listOwnScans({ page: 1, limit: 10 });

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/patient-portal"
            className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Dashboard
          </Link>
          <h1 className="text-3xl font-black tracking-tight" style={{ color: "#F3EEE3" }}>
            {isReportsView ? "Medical Reports" : "Screening History"}
          </h1>
          <p className="text-sm text-gray-400">
            {isReportsView
              ? "Download AI-generated (unreviewed) and doctor-reviewed PDF reports for your saved screenings."
              : "View previous retinal OCT screenings, open persistent results, and manage doctor sharing."}
          </p>
        </div>

        <Link
          href="/scan"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm"
          style={{ backgroundColor: "#F3EEE3", color: "#123C3A" }}
        >
          <ScanLine className="h-4 w-4" /> Start New Screening
        </Link>
      </div>

      {/* View Switch Tabs */}
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
        <Link
          href="/patient-portal/scans"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border transition-colors"
          style={
            !isReportsView
              ? {
                  backgroundColor: "rgba(36,107,98,0.28)",
                  borderColor: "rgba(36,107,98,0.65)",
                  color: "#F3EEE3",
                }
              : {
                  backgroundColor: "rgba(255,255,255,0.03)",
                  borderColor: "rgba(255,255,255,0.1)",
                  color: "#9ca3af",
                }
          }
        >
          <History className="h-3.5 w-3.5" /> All Screenings
        </Link>
        <Link
          href="/patient-portal/scans?view=reports"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border transition-colors"
          style={
            isReportsView
              ? {
                  backgroundColor: "rgba(36,107,98,0.28)",
                  borderColor: "rgba(36,107,98,0.65)",
                  color: "#F3EEE3",
                }
              : {
                  backgroundColor: "rgba(255,255,255,0.03)",
                  borderColor: "rgba(255,255,255,0.1)",
                  color: "#9ca3af",
                }
          }
        >
          <FileText className="h-3.5 w-3.5" /> Medical Reports (PDF)
        </Link>
      </div>

      <ScanHistoryClient
        initialItems={initial.items}
        initialTotal={initial.total}
        initialPage={initial.page}
        initialTotalPages={initial.totalPages}
        initialError={initial.success ? undefined : initial.message}
      />
    </div>
  );
}
