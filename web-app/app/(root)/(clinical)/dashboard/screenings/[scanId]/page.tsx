import Link from "next/link";
import { ArrowLeft, Download, ShieldAlert } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getScanByIdAuthorized } from "@/lib/actions/scan.actions";
import DoctorReviewForm from "./review-form";

export const dynamic = "force-dynamic";

export default async function ScreeningReviewDetailPage({
  params,
}: {
  params: Promise<{ scanId: string }>;
}) {
  await requireRole(["doctor"]);
  const { scanId } = await params;
  const result = await getScanByIdAuthorized(scanId);

  if (!result.success || !result.scan) {
    return (
      <div className="max-w-3xl space-y-6">
        <Link
          href="/dashboard/screenings"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Review Queue
        </Link>
        <div className="p-8 rounded-2xl bg-red-500/5 border border-red-500/25 space-y-2">
          <div className="flex items-center gap-2 text-red-400 font-bold">
            <ShieldAlert className="h-5 w-5" />
            <span>{result.forbidden ? "Access Denied" : "Scan Unavailable"}</span>
          </div>
          <p className="text-sm text-gray-400">
            {result.message || "This scan has not been shared with your account."}
          </p>
        </div>
      </div>
    );
  }

  const scan = result.scan;

  return (
    <div className="max-w-4xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/dashboard/screenings"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Review Queue
        </Link>
        <a
          href={`/api/reports/${encodeURIComponent(scan.id)}/pdf`}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-800 border border-gray-700 text-gray-200 text-xs font-bold hover:bg-gray-700"
        >
          <Download className="h-4 w-4" /> Download Current PDF
        </a>
      </div>

      <div>
        <h1 className="text-2xl md:text-3xl font-black text-gray-100">
          Doctor Screening Review
        </h1>
        <p className="text-sm text-gray-400 mt-1">
          Patient: <strong className="text-gray-200">{scan.patientName}</strong> · File:{" "}
          <span className="text-gray-300">{scan.fileName}</span> ·{" "}
          {new Date(scan.createdAt).toLocaleString()}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Original OCT Image */}
        <div className="rounded-2xl bg-black border border-gray-800 overflow-hidden flex flex-col">
          {scan.hasImage ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/scans/${encodeURIComponent(scan.id)}/image`}
                alt="Patient OCT scan for doctor review"
                className="w-full h-80 object-contain bg-black"
              />
              <p className="px-4 py-2.5 text-[11px] text-gray-500 border-t border-gray-800">
                Private GridFS OCT Image · Scan ID: <span className="font-mono">{scan.id}</span>
              </p>
            </>
          ) : (
            <div className="h-80 flex items-center justify-center text-xs text-gray-500">
              No image stored
            </div>
          )}
        </div>

        {/* Immutable Original AI Prediction */}
        <div className="rounded-2xl bg-gray-900/50 border border-gray-800 p-6 space-y-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-blue-400">
              Original AI Prediction (Immutable)
            </p>
            <h2 className="text-3xl font-black text-gray-100 mt-1">{scan.predictedClass}</h2>
            <p className="text-sm text-gray-300 mt-1">
              Softmax Confidence:{" "}
              <strong className="text-blue-400">{(scan.confidence * 100).toFixed(2)}%</strong>
            </p>
            <p className="text-[11px] text-gray-500 mt-1">
              Model: {scan.modelName} v{scan.modelVersion} · Confidence does not represent severity.
            </p>
          </div>

          {scan.probabilities ? (
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Class Probabilities
              </p>
              {Object.entries(scan.probabilities).map(([label, prob]) => {
                const pct = Number.isFinite(prob) ? Math.max(0, Math.min(100, prob * 100)) : 0;
                return (
                  <div key={label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-300 font-semibold">{label}</span>
                      <span className="text-gray-400">{pct.toFixed(2)}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-gray-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          label === scan.predictedClass ? "bg-blue-500" : "bg-gray-600"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          <p className="text-[11px] text-yellow-300/80 bg-yellow-500/5 border border-yellow-500/20 rounded-xl p-3">
            {scan.disclaimer}
          </p>
        </div>
      </div>

      {/* Separate Review Persistence Form */}
      <DoctorReviewForm
        scanId={scan.id}
        initialNotes={scan.report?.clinicalNotes || ""}
        initialFurtherAssessment={scan.report?.furtherAssessmentRecommended || false}
        alreadyReviewed={scan.report?.reviewType === "doctor_reviewed"}
        reportCode={scan.report?.reportCode || null}
      />
    </div>
  );
}
