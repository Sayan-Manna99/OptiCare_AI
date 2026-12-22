"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { Search, Users, ChevronLeft, ChevronRight, ShieldCheck, AlertCircle, Loader2 } from "lucide-react";
import {
  getAuthorizedPatients,
  type AuthorizedPatientItem,
} from "@/lib/actions/patient-directory.actions";

interface PatientsDirectoryClientProps {
  initialItems: AuthorizedPatientItem[];
  initialTotal: number;
  initialPage: number;
  initialTotalPages: number;
  initialError?: string;
}

export default function PatientsDirectoryClient({
  initialItems,
  initialTotal,
  initialPage,
  initialTotalPages,
  initialError,
}: PatientsDirectoryClientProps) {
  const [items, setItems] = useState(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | undefined>(initialError);
  const [isPending, startTransition] = useTransition();

  const fetchPage = (nextSearch: string, nextPage: number) => {
    startTransition(async () => {
      setError(undefined);
      const res = await getAuthorizedPatients({
        search: nextSearch,
        page: nextPage,
        limit: 10,
      });
      if (!res.success) {
        setError(res.message || "Could not load authorized patients.");
        return;
      }
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.totalPages);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPage(search, 1);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-100 tracking-tight">
            Authorized Patients
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Displays only patients who have explicitly authorized profile sharing with your account.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400 text-xs font-bold w-fit">
          <ShieldCheck className="h-4 w-4" /> Consent-Scoped Access
        </div>
      </div>

      <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search authorized patients by name or user ID..."
            className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-900/40 border border-gray-800 text-gray-200 focus:outline-none focus:border-blue-500"
          />
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
        >
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          Search
        </button>
      </form>

      {error ? (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 flex items-start gap-3 text-sm text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      ) : null}

      {items.length === 0 ? (
        <div className="p-12 rounded-3xl bg-gray-900/40 border border-gray-800 text-center space-y-3">
          <div className="h-12 w-12 rounded-2xl bg-gray-800 border border-gray-700 flex items-center justify-center mx-auto text-gray-500">
            <Users className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-gray-200">No Authorized Patients Found</h2>
          <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
            {search
              ? "No authorized patient matches your search query."
              : "Patients appear here only after they register and explicitly authorize profile sharing with you from their Doctor Directory."}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-gray-900/40 border border-gray-800 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-gray-800 bg-gray-800/20">
                <th className="px-6 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                  Patient ID
                </th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                  Name
                </th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                  Demographics
                </th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                  Authorized On
                </th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                  Saved Scans
                </th>
                <th className="px-6 py-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest text-right">
                  Profile
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/50">
              {items.map((patient) => (
                <tr key={patient.userId} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-4">
                    <span className="text-xs font-mono text-blue-400 bg-blue-600/5 px-2 py-1 rounded border border-blue-600/15">
                      {patient.userId.slice(-8)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm font-bold text-gray-200">{patient.fullName}</td>
                  <td className="px-6 py-4 text-xs text-gray-400">
                    {patient.age !== null ? `${patient.age}y` : "Age unset"} •{" "}
                    {patient.gender || "Gender unset"}
                  </td>
                  <td className="px-6 py-4 text-xs text-gray-400">
                    {new Date(patient.authorizedAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-xs text-gray-300">
                    {patient.scanCount}
                    {patient.lastScanClass ? ` (${patient.lastScanClass})` : ""}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      href={`/dashboard/patients/${encodeURIComponent(patient.userId)}`}
                      className="text-xs font-bold text-blue-400 hover:text-blue-300 bg-blue-600/10 border border-blue-600/20 px-3 py-1.5 rounded-lg"
                    >
                      View Profile
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between text-xs font-bold text-gray-500">
        <p>
          Showing {items.length} of {total} authorized patient{total === 1 ? "" : "s"}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1 || isPending}
            onClick={() => fetchPage(search, page - 1)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-gray-800 hover:bg-gray-800 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>
          <span className="px-2">
            Page {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages || isPending}
            onClick={() => fetchPage(search, page + 1)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-gray-800 hover:bg-gray-800 disabled:opacity-40"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
