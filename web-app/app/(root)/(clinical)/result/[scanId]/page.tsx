import Link from "next/link";
import {
  CheckCircle,
  HelpCircle,
  Activity,
  Info,
  ScanLine,
  Download,
  ArrowLeft,
  Shield,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";
import { requireAuth } from "@/lib/auth/session";
import {
  getScanByIdAuthorized,
  listAvailableDoctorsForSharing,
} from "@/lib/actions/scan.actions";
import ShareScanPanel from "./share-scan-panel";

export const dynamic = "force-dynamic";

const classDescriptions: Record<string, string> = {
  CNV: "Choroidal Neovascularization (screening category). This output is not a confirmed diagnosis. Please share this scan with a qualified ophthalmologist for professional review.",
  DME: "Diabetic Macular Edema (screening category). This output is not a confirmed diagnosis. Please consult a qualified ophthalmologist for clinical evaluation.",
  DRUSEN:
    "Drusen deposits (screening category). This output is not a confirmed diagnosis. A qualified ophthalmologist should evaluate this scan.",
  NORMAL:
    "No retinal abnormality class was predicted by the model. Because AI screening can miss conditions, continue routine eye examinations with a qualified clinician.",
  "Uncertain Prediction":
    "Model confidence fell below the 65% screening threshold. Consider uploading a clearer grayscale OCT scan or consulting an ophthalmologist.",
};

export default async function PersistentResultPage({
  params,
}: {
  params: Promise<{ scanId: string }>;
}) {
  const session = await requireAuth();
  const { scanId } = await params;
  const result = await getScanByIdAuthorized(scanId);

  if (!result.success || !result.scan) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Link
          href={session.user.role === "doctor" ? "/dashboard/screenings" : "/patient-portal/scans"}
          className="inline-flex items-center gap-2 text-gray-400 hover:text-gray-200 text-sm"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>

        <div className="rounded-2xl border border-red-500/25 bg-red-500/5 p-8 space-y-3">
          <div className="flex items-center gap-2.5 text-red-400">
            <ShieldAlert className="h-5 w-5" />
            <h1 className="text-xl font-bold">
              {result.forbidden ? "Access Denied" : "Screening Record Not Found"}
            </h1>
          </div>
          <p className="text-sm text-gray-400">
            {result.message || "You do not have permission to view this scan record."}
          </p>
        </div>
      </div>
    );
  }

  const scan = result.scan;
  const isNormal = scan.predictedClass === "NORMAL";
  const isUncertain = scan.predictedClass === "Uncertain Prediction";
  const confPct = Math.max(0, Math.min(100, scan.confidence * 100)).toFixed(2);
  const backHref =
    session.user.role === "doctor" ? "/dashboard/screenings" : "/patient-portal/scans";

  const doctorsRes =
    session.user.role === "patient" ? await listAvailableDoctorsForSharing() : { doctors: [] };

  const theme = isNormal
    ? {
        wrapper: "bg-teal-400/5 border-teal-400/20",
        iconBox: "bg-teal-400/10 border-teal-400/20",
        text: "text-teal-400",
        subtitle: "No retinal abnormality category predicted — continue routine clinical care.",
        Icon: CheckCircle,
      }
    : isUncertain
      ? {
          wrapper: "bg-yellow-500/5 border-yellow-500/25",
          iconBox: "bg-yellow-500/10 border-yellow-500/25",
          text: "text-yellow-400",
          subtitle: "Low model confidence — inconclusive screening output.",
          Icon: HelpCircle,
        }
      : {
          wrapper: "bg-red-500/5 border-red-500/20",
          iconBox: "bg-red-500/10 border-red-500/20",
          text: "text-red-400",
          subtitle: "Potential retinal abnormality category detected — clinician review advised.",
          Icon: Activity,
        };

  const StatusIcon = theme.Icon;
  const isDoctorReviewed = scan.report?.reviewType === "doctor_reviewed";

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 text-gray-400 hover:text-gray-200 text-sm transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {session.user.role === "doctor" ? "Back to Review Queue" : "Back to Screening History"}
        </Link>

        <span
          className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
            isDoctorReviewed
              ? "bg-teal-500/10 border-teal-500/30 text-teal-300"
              : "bg-yellow-500/10 border-yellow-500/30 text-yellow-300"
          }`}
        >
          {isDoctorReviewed ? "Doctor-Reviewed Report" : "AI-Generated (Unreviewed)"}
        </span>
      </div>

      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-100">
          Persistent OCT Screening Record
        </h1>
        <p className="text-gray-400 text-sm mt-1">
          Scan ID: <span className="font-mono text-gray-200">{scan.id}</span> · File:{" "}
          <span className="text-gray-200">{scan.fileName}</span> ·{" "}
          {new Date(scan.createdAt).toLocaleString()}
        </p>
      </div>

      {/* Main Class Card + Private Image */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <div className="md:col-span-3 space-y-4">
          <div className={`rounded-2xl border p-6 flex items-start gap-4 ${theme.wrapper}`}>
            <div
              className={`h-12 w-12 rounded-xl border flex items-center justify-center shrink-0 ${theme.iconBox}`}
            >
              <StatusIcon className={`h-6 w-6 ${theme.text}`} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                Original AI Prediction (Immutable)
              </p>
              <h2 className="text-2xl font-black text-gray-100 mt-1">{scan.predictedClass}</h2>
              <p className={`text-xs font-medium mt-1 ${theme.text}`}>{theme.subtitle}</p>
              {isUncertain && scan.topClass ? (
                <p className="text-xs text-gray-400 mt-1.5">
                  Highest-scoring class (below 65%):{" "}
                  <strong className="text-gray-200">{scan.topClass}</strong>
                </p>
              ) : null}
            </div>
          </div>

          <div className="rounded-xl bg-gray-800/80 border border-gray-700 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-gray-300 text-sm font-medium">Model Confidence (Softmax)</p>
              <span className="text-blue-400 font-bold text-lg">{confPct}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-blue-600 to-blue-400 h-2 rounded-full"
                style={{ width: `${confPct}%` }}
              />
            </div>
            <p className="text-gray-400 text-xs">
              Confidence does <strong className="text-gray-200">not</strong> indicate disease stage
              or clinical severity.
            </p>
          </div>
        </div>

        <div className="md:col-span-2 rounded-2xl bg-black border border-gray-800 overflow-hidden flex flex-col">
          {scan.hasImage ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/scans/${encodeURIComponent(scan.id)}/image`}
                alt="Saved grayscale retinal OCT scan"
                className="w-full h-56 object-contain bg-black"
              />
              <p className="px-3 py-2 text-[10px] text-gray-500 border-t border-gray-800 text-center">
                Private GridFS image (authorized access only)
              </p>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-6 text-xs text-gray-500">
              No image stored
            </div>
          )}
        </div>
      </div>

      {/* Probabilities */}
      {scan.probabilities ? (
        <div className="rounded-xl bg-gray-800/70 border border-gray-700 p-5 space-y-3">
          <p className="text-sm font-semibold text-gray-200">
            Per-Class Probabilities ({scan.modelName} v{scan.modelVersion})
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Object.entries(scan.probabilities).map(([label, prob]) => {
              const pct = Number.isFinite(prob) ? Math.max(0, Math.min(100, prob * 100)) : 0;
              return (
                <div key={label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-gray-300">{label}</span>
                    <span className="text-gray-400">{pct.toFixed(2)}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        label === scan.predictedClass ? "bg-blue-500" : "bg-gray-500"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Separate Doctor Review Section */}
      <div className="rounded-xl bg-gray-900/60 border border-gray-800 p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-gray-200 font-semibold text-sm">
            <Stethoscope className="h-4 w-4 text-teal-400" />
            Doctor Review (Stored Separately from AI Output)
          </div>
          {session.user.role === "doctor" ? (
            <Link
              href={`/dashboard/screenings/${encodeURIComponent(scan.id)}`}
              className="text-xs font-bold text-blue-400 hover:underline"
            >
              Open Review Form
            </Link>
          ) : null}
        </div>

        {isDoctorReviewed && scan.report ? (
          <div className="space-y-2 text-sm">
            <p className="text-xs text-teal-400 font-semibold">
              Reviewed by {scan.report.reviewedByName || "Authorized Doctor"}
              {scan.report.reviewedAt
                ? ` on ${new Date(scan.report.reviewedAt).toLocaleString()}`
                : ""}
            </p>
            <p className="text-gray-200 leading-relaxed">{scan.report.clinicalNotes}</p>
            <p className="text-xs text-gray-400">
              Further professional assessment recommended:{" "}
              <strong className="text-gray-200">
                {scan.report.furtherAssessmentRecommended ? "Yes" : "No"}
              </strong>
            </p>
          </div>
        ) : (
          <p className="text-xs text-gray-500">
            Not yet reviewed by a doctor. The original AI prediction remains clearly marked as
            unreviewed.
          </p>
        )}
      </div>

      {/* Explicit Per-Scan Doctor Sharing (Patient Only) */}
      {session.user.role === "patient" ? (
        <ShareScanPanel
          scanId={scan.id}
          initialSharedIds={scan.sharedWithDoctorIds}
          doctors={doctorsRes.doctors}
        />
      ) : null}

      {/* Screening Guidance & Disclaimer */}
      <div className="rounded-xl bg-gray-800/70 border border-gray-700 p-5 space-y-2">
        <div className="flex items-center gap-2 text-gray-200 font-semibold text-sm">
          <Shield className="h-4 w-4 text-blue-400" />
          Screening Guidance
        </div>
        <p className="text-sm text-gray-400 leading-relaxed">
          {classDescriptions[scan.predictedClass] || scan.disclaimer}
        </p>
      </div>

      <div className="rounded-xl bg-yellow-400/5 border border-yellow-400/20 px-5 py-4 flex items-start gap-3 text-xs text-yellow-200/80 leading-relaxed">
        <Info className="h-4 w-4 text-yellow-400 mt-0.5 shrink-0" />
        <div className="space-y-1">
          <p>
            <strong>AI-Assisted Screening Disclaimer:</strong> {scan.disclaimer}
          </p>
          {scan.warnings.map((w, i) => (
            <p key={i} className="text-yellow-300/75">
              <strong>Limitation:</strong> {w}
            </p>
          ))}
        </div>
      </div>

      {/* Real Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Link
          href="/scan"
          className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-gray-800 border border-gray-700 hover:border-teal-500/40 text-gray-200 font-semibold text-sm transition-all"
        >
          <ScanLine className="h-4 w-4" /> New Screening
        </Link>

        <a
          href={`/api/reports/${encodeURIComponent(scan.id)}/pdf`}
          className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl text-white font-semibold text-sm transition-opacity hover:opacity-95 shadow-lg"
          style={{ backgroundColor: "#246B62" }}
        >
          <Download className="h-4 w-4" />
          Download Report ({isDoctorReviewed ? "Reviewed" : "AI-Only"})
        </a>

        <Link
          href={session.user.role === "doctor" ? "/dashboard/consultations" : "/patient-portal/doctors"}
          className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl text-white font-semibold text-sm transition-opacity hover:opacity-95 shadow-lg"
          style={{ backgroundColor: "#C47C55" }}
        >
          <Stethoscope className="h-4 w-4" />
          {session.user.role === "doctor" ? "Open Consultations" : "Find / Book a Doctor"}
        </Link>
      </div>
    </div>
  );
}
