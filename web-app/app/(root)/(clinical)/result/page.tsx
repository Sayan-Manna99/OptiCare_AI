import Link from "next/link";
import { ScanLine, History, Info } from "lucide-react";
import { requireAuth } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function ResultIndexPage() {
  const session = await requireAuth();

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="rounded-2xl border border-gray-800 bg-gray-900/40 p-8 space-y-4">
        <div className="flex items-center gap-2.5 text-blue-400">
          <Info className="h-5 w-5" />
          <h1 className="text-xl font-bold text-gray-100">Persistent Screening Results</h1>
        </div>
        <p className="text-sm text-gray-400 leading-relaxed">
          Temporary URL query-parameter results have been replaced with persistent,
          database-authorized screening pages at <code>/result/[scanId]</code>.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/scan"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold"
          >
            <ScanLine className="h-4 w-4" /> New OCT Scan
          </Link>
          <Link
            href={session.user.role === "doctor" ? "/dashboard/screenings" : "/patient-portal/scans"}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-gray-200 text-sm font-bold hover:bg-gray-700"
          >
            <History className="h-4 w-4" /> View Saved Screenings
          </Link>
        </div>
      </div>
    </div>
  );
}
