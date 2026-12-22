"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { Brain, Download, Eye, ChevronLeft, ChevronRight, AlertCircle } from "lucide-react";
import { listOwnScans } from "@/lib/actions/scan.actions";

interface ScanRow {
  id: string;
  fileName: string;
  predictedClass: string;
  confidence: number;
  reviewStatus: string;
  sharedCount: number;
  reportCode: string | null;
  reportType: string | null;
  createdAt: string;
}

interface ScanHistoryClientProps {
  initialItems: ScanRow[];
  initialTotal: number;
  initialPage: number;
  initialTotalPages: number;
  initialError?: string;
}

export default function ScanHistoryClient({
  initialItems,
  initialTotal,
  initialPage,
  initialTotalPages,
  initialError,
}: ScanHistoryClientProps) {
  const [items, setItems] = useState(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [error, setError] = useState(initialError);
  const [isPending, startTransition] = useTransition();

  const loadPage = (nextPage: number) => {
    startTransition(async () => {
      setError(undefined);
      const res = await listOwnScans({ page: nextPage, limit: 10 });
      if (!res.success) {
        setError(res.message || "Could not load scan history.");
        return;
      }
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.totalPages);
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black text-gray-100 tracking-tight">My Retinal OCT History</h1>
        <p className="text-sm text-gray-400 mt-1">
          Saved screenings stored privately in MongoDB. Open any result to download its PDF report
          or explicitly share it with a doctor.
        </p>
      </div>

      {error ? (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 flex items-start gap-3 text-sm text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      ) : null}

      {items.length === 0 ? (
        <div className="p-12 rounded-3xl bg-gray-900/40 border border-gray-800 text-center space-y-3">
          <Brain className="h-10 w-10 text-gray-600 mx-auto" />
          <h2 className="text-lg font-bold text-gray-200">No Saved Screenings Yet</h2>
          <p className="text-sm text-gray-500">
            Upload a grayscale retinal OCT image on the Scan page to create your first saved record.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-gray-900/40 border border-gray-800 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-gray-800 bg-gray-800/20">
                <th className="px-5 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                  Date
                </th>
                <th className="px-5 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                  File
                </th>
                <th className="px-5 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                  Prediction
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
              {items.map((row) => (
                <tr key={row.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 py-4 text-xs text-gray-400">
                    {new Date(row.createdAt).toLocaleString()}
                  </td>
                  <td className="px-5 py-4 text-sm font-medium text-gray-200 max-w-[180px] truncate">
                    {row.fileName}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                        row.predictedClass === "NORMAL"
                          ? "bg-teal-500/10 text-teal-400 border-teal-500/20"
                          : row.predictedClass === "Uncertain Prediction"
                            ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
                            : "bg-red-500/10 text-red-400 border-red-500/20"
                      }`}
                    >
                      {row.predictedClass}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-xs text-gray-300">
                    {(row.confidence * 100).toFixed(2)}%
                  </td>
                  <td className="px-5 py-4 text-xs text-gray-400">
                    {row.reviewStatus === "reviewed"
                      ? "Doctor-Reviewed"
                      : row.reviewStatus === "pending_review"
                        ? `Pending (${row.sharedCount} shared)`
                        : "AI-Only (Private)"}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/result/${encodeURIComponent(row.id)}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600/15 border border-blue-600/30 text-blue-300 text-xs font-bold hover:bg-blue-600/25"
                      >
                        <Eye className="h-3.5 w-3.5" /> View
                      </Link>
                      <a
                        href={`/api/reports/${encodeURIComponent(row.id)}/pdf`}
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

      <div className="flex items-center justify-between text-xs font-bold text-gray-500">
        <p>
          Showing {items.length} of {total} scan{total === 1 ? "" : "s"}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1 || isPending}
            onClick={() => loadPage(page - 1)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-gray-800 hover:bg-gray-800 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>
          <span>
            Page {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages || isPending}
            onClick={() => loadPage(page + 1)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-gray-800 hover:bg-gray-800 disabled:opacity-40"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
