"use client";

import React, { useState, useTransition } from "react";
import { ShieldCheck, ShieldOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  authorizeDoctorAccess,
  revokeDoctorAccess,
} from "@/lib/actions/patient-directory.actions";

interface SharingToggleProps {
  doctorUserId: string;
  initialAuthorized: boolean;
}

export default function SharingToggle({
  doctorUserId,
  initialAuthorized,
}: SharingToggleProps) {
  const [authorized, setAuthorized] = useState(initialAuthorized);
  const [isPending, startTransition] = useTransition();

  const handleToggle = () => {
    startTransition(async () => {
      const res = authorized
        ? await revokeDoctorAccess(doctorUserId)
        : await authorizeDoctorAccess(doctorUserId);
      if (!res.success) {
        toast.error(res.message || "Could not update sharing permission.");
        return;
      }
      setAuthorized(!authorized);
      toast.success(res.message || "Sharing preference updated.");
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleToggle}
      className={
        authorized
          ? "inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 text-sm font-bold transition-colors disabled:opacity-50"
          : "inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/35 text-teal-300 text-sm font-bold transition-colors disabled:opacity-50"
      }
    >
      {isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : authorized ? (
        <ShieldOff className="h-4 w-4" />
      ) : (
        <ShieldCheck className="h-4 w-4" />
      )}
      {authorized ? "Revoke Doctor Access" : "Authorize Profile Sharing"}
    </button>
  );
}
