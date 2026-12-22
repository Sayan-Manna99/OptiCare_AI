"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileCheck2, Loader2, Download } from "lucide-react";
import { toast } from "sonner";
import { submitDoctorReview } from "@/lib/actions/scan.actions";

interface DoctorReviewFormProps {
  scanId: string;
  initialNotes: string;
  initialFurtherAssessment: boolean;
  alreadyReviewed: boolean;
  reportCode: string | null;
}

export default function DoctorReviewForm({
  scanId,
  initialNotes,
  initialFurtherAssessment,
  alreadyReviewed,
  reportCode: initialReportCode,
}: DoctorReviewFormProps) {
  const router = useRouter();
  const [notes, setNotes] = useState(initialNotes);
  const [furtherAssessment, setFurtherAssessment] = useState(initialFurtherAssessment);
  const [reviewed, setReviewed] = useState(alreadyReviewed);
  const [reportCode, setReportCode] = useState(initialReportCode);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await submitDoctorReview({
        scanId,
        clinicalNotes: notes,
        furtherAssessmentRecommended: furtherAssessment,
      });
      if (!res.success) {
        toast.error(res.message || "Could not save review.");
        return;
      }
      setReviewed(true);
      if (res.reportCode) setReportCode(res.reportCode);
      toast.success(res.message);
      router.refresh();
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-gray-900/50 border border-gray-800 p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-100">Doctor Review &amp; Report Finalization</h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Stored separately in the <code>reports</code> collection. The original AI prediction is
            never overwritten.
          </p>
        </div>
        {reviewed ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/25 text-teal-300 text-xs font-bold">
            <CheckCircle2 className="h-3.5 w-3.5" /> Doctor-Reviewed{" "}
            {reportCode ? `(${reportCode})` : ""}
          </span>
        ) : null}
      </div>

      <div className="space-y-2">
        <label
          htmlFor="clinicalNotes"
          className="text-[10px] font-black uppercase tracking-widest text-gray-400"
        >
          Doctor&apos;s Review Notes
        </label>
        <textarea
          id="clinicalNotes"
          required
          minLength={5}
          rows={5}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Document your assessment, observations, and whether the AI screening output warrants follow-up..."
          className="w-full px-4 py-3 rounded-xl bg-gray-950 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
        />
      </div>

      <label className="flex items-center gap-3 p-4 rounded-xl bg-gray-950 border border-gray-800 cursor-pointer">
        <input
          type="checkbox"
          checked={furtherAssessment}
          onChange={(e) => setFurtherAssessment(e.target.checked)}
          className="h-4 w-4 rounded accent-blue-600"
        />
        <span className="text-sm text-gray-300">
          Further professional ophthalmologic assessment recommended
        </span>
      </label>

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        {reviewed ? (
          <a
            href={`/api/reports/${encodeURIComponent(scanId)}/pdf`}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gray-800 border border-gray-700 text-gray-200 text-sm font-bold hover:bg-gray-700"
          >
            <Download className="h-4 w-4" /> Download Reviewed PDF
          </a>
        ) : null}
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileCheck2 className="h-4 w-4" />
          )}
          {reviewed ? "Update Reviewed Report" : "Save Review & Finalize Report"}
        </button>
      </div>
    </form>
  );
}
