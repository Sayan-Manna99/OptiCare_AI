"use client";

import React, { useState, useTransition } from "react";
import { CalendarClock, Save, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { updateDoctorAvailability } from "@/lib/actions/consultation.actions";
import { ALLOWED_DURATIONS, WEEKDAYS } from "@/lib/consultations/slots";
import type { IAvailabilitySchedule } from "@/lib/models/doctor-profile.model";

interface AvailabilityFormProps {
  initialSchedule: IAvailabilitySchedule;
}

export default function AvailabilityForm({ initialSchedule }: AvailabilityFormProps) {
  const [days, setDays] = useState<string[]>(initialSchedule.days || ["Mon", "Tue", "Wed", "Thu", "Fri"]);
  const [startTime, setStartTime] = useState(initialSchedule.startTime || "10:00");
  const [endTime, setEndTime] = useState(initialSchedule.endTime || "16:00");
  const [slotDurationMinutes, setSlotDurationMinutes] = useState<number>(
    initialSchedule.slotDurationMinutes || 30,
  );
  const [timezone, setTimezone] = useState(initialSchedule.timezone || "Asia/Kolkata");
  const [isPending, startTransition] = useTransition();

  const toggleDay = (day: string) => {
    setDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateDoctorAvailability({
        days,
        startTime,
        endTime,
        slotDurationMinutes,
        timezone,
      });
      if (!res.success) {
        toast.error(res.message || "Could not save availability.");
        return;
      }
      toast.success(res.message);
    });
  };

  return (
    <form
      onSubmit={handleSave}
      className="max-w-4xl p-8 rounded-3xl bg-gray-900/40 border border-gray-800 space-y-6 mt-8"
    >
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
          <CalendarClock className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-100">Consultation Availability Schedule</h2>
          <p className="text-xs text-gray-400">
            Patients book open slots directly from this schedule. Double booking is blocked
            server-side and by MongoDB unique partial index.
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">
          Available Days
        </p>
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((day) => {
            const active = days.includes(day);
            return (
              <button
                type="button"
                key={day}
                onClick={() => toggleDay(day)}
                className={
                  active
                    ? "px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold border border-blue-500"
                    : "px-4 py-2 rounded-xl bg-gray-950 text-gray-400 text-xs font-bold border border-gray-800 hover:border-gray-600"
                }
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="space-y-2">
          <label
            htmlFor="availStart"
            className="text-[10px] font-black uppercase tracking-widest text-gray-400"
          >
            Start Time
          </label>
          <input
            id="availStart"
            type="time"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-gray-950 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="availEnd"
            className="text-[10px] font-black uppercase tracking-widest text-gray-400"
          >
            End Time
          </label>
          <input
            id="availEnd"
            type="time"
            required
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-gray-950 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="availDuration"
            className="text-[10px] font-black uppercase tracking-widest text-gray-400"
          >
            Duration (Minutes)
          </label>
          <select
            id="availDuration"
            value={slotDurationMinutes}
            onChange={(e) => setSlotDurationMinutes(Number(e.target.value))}
            className="w-full px-3 py-2.5 rounded-xl bg-gray-950 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
          >
            {ALLOWED_DURATIONS.map((d) => (
              <option key={d} value={d}>
                {d} min
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="availTz"
            className="text-[10px] font-black uppercase tracking-widest text-gray-400"
          >
            Timezone
          </label>
          <select
            id="availTz"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-gray-950 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
          >
            <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
            <option value="UTC">UTC</option>
          </select>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-bold disabled:opacity-50"
        >
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Availability
        </button>
      </div>
    </form>
  );
}
