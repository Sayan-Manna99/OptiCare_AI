"use client";

import React, { useState, useTransition } from "react";
import { ShieldCheck, ShieldOff, Loader2, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import { shareScanWithDoctor, unshareScanWithDoctor } from "@/lib/actions/scan.actions";

interface DoctorOption {
  userId: string;
  fullName: string;
  specialization: string;
  hospitalOrClinic: string;
  verificationStatus: "unverified" | "pending" | "verified";
}

interface ShareScanPanelProps {
  scanId: string;
  initialSharedIds: string[];
  doctors: DoctorOption[];
}

export default function ShareScanPanel({
  scanId,
  initialSharedIds,
  doctors,
}: ShareScanPanelProps) {
  const [sharedIds, setSharedIds] = useState<string[]>(initialSharedIds);
  const [busyDoctorId, setBusyDoctorId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const toggleShare = (doctorId: string, currentlyShared: boolean) => {
    setBusyDoctorId(doctorId);
    startTransition(async () => {
      const res = currentlyShared
        ? await unshareScanWithDoctor(scanId, doctorId)
        : await shareScanWithDoctor(scanId, doctorId);
      setBusyDoctorId(null);
      if (!res.success) {
        toast.error(res.message || "Could not update sharing permission.");
        return;
      }
      setSharedIds((prev) =>
        currentlyShared ? prev.filter((id) => id !== doctorId) : [...prev, doctorId],
      );
      toast.success(res.message);
    });
  };

  return (
    <div className="rounded-xl bg-gray-900/60 border border-gray-800 p-5 space-y-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-gray-200 font-semibold text-sm">
          <Stethoscope className="h-4 w-4 text-blue-400" />
          Explicit Scan Sharing Permissions
        </div>
        <p className="text-xs text-gray-400">
          Sharing your profile does <strong className="text-gray-200">not</strong> automatically
          share medical scans. Choose which doctors can view and review this specific OCT scan.
        </p>
      </div>

      {doctors.length === 0 ? (
        <p className="text-xs text-gray-500">No doctors registered yet in MongoDB.</p>
      ) : (
        <div className="space-y-2.5">
          {doctors.map((doc) => {
            const isShared = sharedIds.includes(doc.userId);
            const busy = isPending && busyDoctorId === doc.userId;
            return (
              <div
                key={doc.userId}
                className="p-3.5 rounded-xl bg-black/40 border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-gray-200">{doc.fullName}</p>
                  <p className="text-[11px] text-gray-500">
                    {doc.specialization} • {doc.hospitalOrClinic} •{" "}
                    {doc.verificationStatus === "verified" ? "Verified" : "Unverified"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => toggleShare(doc.userId, isShared)}
                  className={
                    isShared
                      ? "inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 text-xs font-bold disabled:opacity-50"
                      : "inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/35 text-teal-300 text-xs font-bold disabled:opacity-50"
                  }
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : isShared ? (
                    <ShieldOff className="h-3.5 w-3.5" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  )}
                  {isShared ? "Revoke Scan" : "Share This Scan"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
