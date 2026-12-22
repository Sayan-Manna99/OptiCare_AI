"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  Search,
  Stethoscope,
  Building2,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { listDoctors, type PublicDoctorItem } from "@/lib/actions/doctor-directory.actions";

interface DoctorDirectoryClientProps {
  initialItems: PublicDoctorItem[];
  specializations: string[];
  initialTotal: number;
  initialPage: number;
  initialTotalPages: number;
  initialError?: string;
}

export default function DoctorDirectoryClient({
  initialItems,
  specializations,
  initialTotal,
  initialPage,
  initialTotalPages,
  initialError,
}: DoctorDirectoryClientProps) {
  const [items, setItems] = useState(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [search, setSearch] = useState("");
  const [specialization, setSpecialization] = useState("all");
  const [error, setError] = useState<string | undefined>(initialError);
  const [isPending, startTransition] = useTransition();

  const fetchDoctors = (nextSearch: string, nextSpec: string, nextPage: number) => {
    startTransition(async () => {
      setError(undefined);
      const res = await listDoctors({
        search: nextSearch,
        specialization: nextSpec,
        page: nextPage,
        limit: 12,
      });
      if (!res.success) {
        setError(res.message || "Could not load doctors.");
        return;
      }
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.totalPages);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchDoctors(search, specialization, 1);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black text-gray-100 tracking-tight">Doctor Directory</h1>
        <p className="text-sm text-gray-400 mt-1">
          Browse EyeDoc doctor profiles stored in MongoDB, manage who can view your profile, and
          open a doctor profile to book an available consultation slot.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative md:col-span-2">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by doctor name, clinic, or qualification..."
            className="w-full pl-12 pr-4 py-3 rounded-xl bg-gray-900/60 border border-gray-800 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={specialization}
          onChange={(e) => {
            const val = e.target.value;
            setSpecialization(val);
            fetchDoctors(search, val, 1);
          }}
          className="px-4 py-3 rounded-xl bg-gray-900/60 border border-gray-800 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
        >
          <option value="all">All Specializations</option>
          {specializations.map((spec) => (
            <option key={spec} value={spec}>
              {spec}
            </option>
          ))}
        </select>

        <button
          type="submit"
          disabled={isPending}
          className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
        >
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          Filter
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
          <Stethoscope className="h-10 w-10 text-gray-600 mx-auto" />
          <h2 className="text-lg font-bold text-gray-200">No Doctors Found</h2>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            {search || specialization !== "all"
              ? "Try clearing your search or specialization filter."
              : "No doctor profiles have been registered yet in MongoDB."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((doc) => (
            <div
              key={doc.userId}
              className="p-6 rounded-3xl bg-gray-900/40 border border-gray-800 hover:border-blue-600/35 transition-all flex flex-col gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-gray-100">{doc.fullName}</h2>
                  <p className="text-xs font-semibold text-blue-400 mt-0.5">
                    {doc.specialization}
                  </p>
                </div>
                {doc.isAuthorizedByPatient ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-500/10 border border-teal-500/25 text-teal-400 text-[10px] font-bold shrink-0">
                    <ShieldCheck className="h-3 w-3" /> Shared
                  </span>
                ) : null}
              </div>

              <div className="space-y-1.5 text-xs text-gray-400">
                <p>
                  <strong className="text-gray-300">Qualifications:</strong> {doc.qualifications}
                </p>
                <p>
                  <strong className="text-gray-300">Experience:</strong> {doc.experienceYears} years
                </p>
                <p className="flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-gray-500 shrink-0" />
                  <span className="truncate">{doc.hospitalOrClinic}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-gray-500 shrink-0" />
                  <span className="truncate">{doc.consultationAvailability}</span>
                </p>
              </div>

              <div className="flex items-center gap-1.5 text-[10px] text-yellow-300/90 bg-yellow-500/5 border border-yellow-500/20 rounded-lg px-2.5 py-1.5 w-fit">
                <ShieldAlert className="h-3 w-3 shrink-0" />
                <span>
                  {doc.verificationStatus === "verified"
                    ? "Verified"
                    : doc.verificationStatus === "pending"
                      ? "Verification Pending"
                      : "Unverified (Self-Entered)"}
                </span>
              </div>

              <Link
                href={`/patient-portal/doctors/${encodeURIComponent(doc.userId)}`}
                className="mt-auto w-full text-center py-2.5 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 border border-blue-600/30 text-blue-300 text-xs font-bold transition-colors"
              >
                View Profile &amp; Sharing
              </Link>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-xs font-bold text-gray-500">
        <p>
          Showing {items.length} of {total} doctor{total === 1 ? "" : "s"}
        </p>
        {totalPages > 1 ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || isPending}
              onClick={() => fetchDoctors(search, specialization, page - 1)}
              className="px-3 py-1.5 rounded-lg border border-gray-800 hover:bg-gray-800 disabled:opacity-40"
            >
              Previous
            </button>
            <span>
              Page {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || isPending}
              onClick={() => fetchDoctors(search, specialization, page + 1)}
              className="px-3 py-1.5 rounded-lg border border-gray-800 hover:bg-gray-800 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
