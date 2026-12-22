"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import {
  getDoctorAvailableSlots,
  requestAppointment,
} from "@/lib/actions/consultation.actions";
import type { GeneratedSlot } from "@/lib/consultations/slots";

interface PatientScanOption {
  id: string;
  fileName: string;
  predictedClass: string;
  createdAt: string;
}

interface BookingPanelProps {
  doctorId: string;
  patientScans: PatientScanOption[];
}

export default function BookingPanel({ doctorId, patientScans }: BookingPanelProps) {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState("");
  const [slots, setSlots] = useState<GeneratedSlot[]>([]);
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [selectedSlot, setSelectedSlot] = useState<string>("");
  const [reason, setReason] = useState("");
  const [sharedScanId, setSharedScanId] = useState("");
  const [slotError, setSlotError] = useState<string | null>(null);
  const [isLoadingSlots, startSlots] = useTransition();
  const [isSubmitting, startSubmit] = useTransition();

  const handleDateChange = (nextDate: string) => {
    setSelectedDate(nextDate);
    setSelectedSlot("");
    setSlotError(null);
    if (!nextDate) {
      setSlots([]);
      return;
    }
    startSlots(async () => {
      const res = await getDoctorAvailableSlots(doctorId, nextDate);
      if (!res.success) {
        setSlotError(res.message || "Could not load available slots.");
        setSlots([]);
        return;
      }
      setTimezone(res.timezone);
      setSlots(res.slots);
    });
  };

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) {
      toast.error("Please pick an available consultation slot.");
      return;
    }
    startSubmit(async () => {
      const res = await requestAppointment({
        doctorId,
        scheduledAtISO: selectedSlot,
        reason,
        sharedScanId: sharedScanId || undefined,
      });
      if (!res.success) {
        toast.error(res.message || "Could not request appointment.");
        return;
      }
      toast.success(res.message);
      router.push(
        res.appointmentId
          ? `/consultations/${res.appointmentId}`
          : "/patient-portal/consultations",
      );
      router.refresh();
    });
  };

  const todayMin = new Date().toISOString().slice(0, 10);

  return (
    <form
      onSubmit={handleBook}
      className="p-6 rounded-2xl bg-gray-950 border border-gray-800 space-y-5"
    >
      <div className="flex items-center gap-2.5 text-gray-100 font-bold text-base">
        <CalendarClock className="h-5 w-5 text-blue-400" />
        Book an Online Consultation
      </div>

      <div className="space-y-2">
        <label
          htmlFor="apptDate"
          className="text-[10px] font-black uppercase tracking-widest text-gray-400"
        >
          1. Select Consultation Date
        </label>
        <input
          id="apptDate"
          type="date"
          min={todayMin}
          value={selectedDate}
          onChange={(e) => handleDateChange(e.target.value)}
          className="w-full sm:w-64 px-4 py-2.5 rounded-xl bg-gray-900 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
        />
      </div>

      {selectedDate ? (
        <div className="space-y-2">
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">
            2. Choose Open Time Slot ({timezone})
          </p>
          {isLoadingSlots ? (
            <div className="flex items-center gap-2 text-xs text-gray-400 py-2">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading real slots from MongoDB...
            </div>
          ) : slotError ? (
            <div className="flex items-center gap-2 text-xs text-red-400">
              <AlertCircle className="h-4 w-4" /> {slotError}
            </div>
          ) : slots.length === 0 ? (
            <p className="text-xs text-gray-500">
              No future slots available on this date (doctor may not work on this weekday).
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {slots.map((slot) => (
                <button
                  type="button"
                  key={slot.iso}
                  disabled={slot.booked}
                  onClick={() => setSelectedSlot(slot.iso)}
                  className={
                    slot.booked
                      ? "px-3.5 py-2 rounded-xl bg-gray-900 border border-gray-800 text-gray-600 text-xs font-bold line-through cursor-not-allowed"
                      : selectedSlot === slot.iso
                        ? "px-3.5 py-2 rounded-xl bg-blue-600 border border-blue-500 text-white text-xs font-bold"
                        : "px-3.5 py-2 rounded-xl bg-gray-900 border border-gray-700 hover:border-blue-500 text-gray-200 text-xs font-bold"
                  }
                >
                  {slot.label}
                  {slot.booked ? " (Booked)" : ""}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}

      <div className="space-y-2">
        <label
          htmlFor="apptReason"
          className="text-[10px] font-black uppercase tracking-widest text-gray-400"
        >
          3. Reason for Consultation
        </label>
        <textarea
          id="apptReason"
          required
          minLength={5}
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Briefly describe your screening question or concern..."
          className="w-full px-4 py-3 rounded-xl bg-gray-900 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="apptScan"
          className="text-[10px] font-black uppercase tracking-widest text-gray-400"
        >
          4. Explicitly Share One Retinal OCT Scan (Optional)
        </label>
        <select
          id="apptScan"
          value={sharedScanId}
          onChange={(e) => setSharedScanId(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl bg-gray-900 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
        >
          <option value="">Do not attach any scan</option>
          {patientScans.map((s) => (
            <option key={s.id} value={s.id}>
              {s.predictedClass} — {s.fileName} ({new Date(s.createdAt).toLocaleDateString()})
            </option>
          ))}
        </select>
        <p className="text-[11px] text-gray-500">
          Only the scan you select here will be shared with this doctor. Other historical scans
          remain private.
        </p>
      </div>

      <button
        type="submit"
        disabled={isSubmitting || !selectedSlot}
        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50"
      >
        {isSubmitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <CheckCircle2 className="h-4 w-4" />
        )}
        Request Consultation
      </button>
    </form>
  );
}
