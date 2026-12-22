"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle, Ban, Save, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  saveConsultationNotes,
  transitionAppointmentStatus,
} from "@/lib/actions/consultation.actions";
import type { AppointmentStatus } from "@/lib/models/appointment.model";

interface ConsultationActionsProps {
  appointmentId: string;
  status: AppointmentStatus;
  viewerRole: "patient" | "doctor";
  initialNotes: string;
}

export default function ConsultationActions({
  appointmentId,
  status,
  viewerRole,
  initialNotes,
}: ConsultationActionsProps) {
  const router = useRouter();
  const [notes, setNotes] = useState(initialNotes);
  const [isPending, startTransition] = useTransition();

  const runAction = (action: "confirm" | "reject" | "cancel" | "complete") => {
    startTransition(async () => {
      const res = await transitionAppointmentStatus({
        appointmentId,
        action,
        note: action === "reject" || action === "complete" ? notes : undefined,
      });
      if (!res.success) {
        toast.error(res.message || "Could not update appointment.");
        return;
      }
      toast.success(res.message);
      router.refresh();
    });
  };

  const handleSaveNotes = () => {
    startTransition(async () => {
      const res = await saveConsultationNotes(appointmentId, notes);
      if (!res.success) {
        toast.error(res.message || "Could not save consultation notes.");
        return;
      }
      toast.success(res.message);
      router.refresh();
    });
  };

  return (
    <div className="p-6 rounded-2xl bg-gray-900/50 border border-gray-800 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-gray-200 uppercase tracking-wider">
          Appointment Controls
        </h2>
        <div className="flex flex-wrap gap-2">
          {viewerRole === "doctor" && status === "pending" ? (
            <>
              <button
                type="button"
                disabled={isPending}
                onClick={() => runAction("confirm")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Appointment
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => runAction("reject")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600/80 hover:bg-red-500 text-white text-xs font-bold disabled:opacity-50"
              >
                <XCircle className="h-3.5 w-3.5" /> Decline Request
              </button>
            </>
          ) : null}

          {viewerRole === "doctor" && status === "confirmed" ? (
            <button
              type="button"
              disabled={isPending}
              onClick={() => runAction("complete")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Mark Completed
            </button>
          ) : null}

          {["pending", "confirmed"].includes(status) ? (
            <button
              type="button"
              disabled={isPending}
              onClick={() => runAction("cancel")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-800 border border-gray-700 hover:bg-gray-700 text-gray-300 text-xs font-bold disabled:opacity-50"
            >
              <Ban className="h-3.5 w-3.5" /> Cancel
            </button>
          ) : null}
        </div>
      </div>

      <div className="space-y-2 pt-1">
        <label
          htmlFor="consultNotes"
          className="text-[10px] font-black uppercase tracking-widest text-gray-500"
        >
          Doctor Consultation Notes (Stored Separately from AI Screening Results)
        </label>
        {viewerRole === "doctor" ? (
          <div className="space-y-2">
            <textarea
              id="consultNotes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write consultation summary or follow-up instructions..."
              className="w-full px-4 py-3 rounded-xl bg-gray-950 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
            />
            <button
              type="button"
              disabled={isPending}
              onClick={handleSaveNotes}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-800 border border-gray-700 hover:bg-gray-700 text-gray-200 text-xs font-bold disabled:opacity-50"
            >
              {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save Notes
            </button>
          </div>
        ) : (
          <p className="text-sm text-gray-300 bg-gray-950 border border-gray-800 rounded-xl px-4 py-3">
            {initialNotes || "No doctor consultation notes recorded yet."}
          </p>
        )}
      </div>
    </div>
  );
}
