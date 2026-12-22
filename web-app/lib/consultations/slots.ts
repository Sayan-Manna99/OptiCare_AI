import type { IAvailabilitySchedule } from "../models/doctor-profile.model";

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export const ALLOWED_DURATIONS = [15, 20, 30, 45, 60] as const;

export const DEFAULT_SCHEDULE: IAvailabilitySchedule = {
  days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
  startTime: "10:00",
  endTime: "16:00",
  slotDurationMinutes: 30,
  timezone: "Asia/Kolkata",
};

const JS_DAY_TO_LABEL: Record<number, string> = {
  0: "Sun",
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
};

export function formatScheduleSummary(schedule: IAvailabilitySchedule): string {
  const daysText = schedule.days.length > 0 ? schedule.days.join(", ") : "By request";
  return `${daysText} | ${schedule.startTime}–${schedule.endTime} (${schedule.slotDurationMinutes}m, ${schedule.timezone})`;
}

function parseMinutes(hhmm: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

/**
 * Generates UTC ISO slot timestamps for a given YYYY-MM-DD date in the doctor's schedule.
 * Supports Asia/Kolkata (+05:30) and UTC natively; defaults cleanly to local offset math.
 */
export function getTimezoneOffsetMinutes(tz: string): number {
  if (tz === "UTC") return 0;
  if (tz === "Asia/Kolkata" || tz === "IST") return 330;
  // Use Intl fallback for arbitrary IANA timezone names
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      timeZoneName: "shortOffset",
    }).formatToParts(now);
    const tzPart = parts.find((p) => p.type === "timeZoneName")?.value || "GMT";
    const m = /GMT([+-]\d{1,2})(?::(\d{2}))?/.exec(tzPart);
    if (!m) return 0;
    const sign = m[1].startsWith("-") ? -1 : 1;
    const hrs = Math.abs(parseInt(m[1], 10));
    const mins = m[2] ? parseInt(m[2], 10) : 0;
    return sign * (hrs * 60 + mins);
  } catch {
    return 0;
  }
}

export interface BookedInterval {
  startMs: number;
  endMs: number;
}

export function intervalsOverlap(
  aStartMs: number,
  aEndMs: number,
  bStartMs: number,
  bEndMs: number,
): boolean {
  return aStartMs < bEndMs && aEndMs > bStartMs;
}

export interface GeneratedSlot {
  iso: string;
  label: string;
  booked: boolean;
}

export function generateSlotsForDate(
  dateStr: string,
  schedule: IAvailabilitySchedule,
  booked: Set<string> | BookedInterval[],
  now: Date = new Date(),
): GeneratedSlot[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return [];
  const [y, m, d] = dateStr.split("-").map(Number);
  const utcDayDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const dayLabel = JS_DAY_TO_LABEL[utcDayDate.getUTCDay()];
  if (!schedule.days.includes(dayLabel)) return [];

  const startMin = parseMinutes(schedule.startTime);
  const endMin = parseMinutes(schedule.endTime);
  const step = schedule.slotDurationMinutes || 30;
  if (startMin === null || endMin === null || endMin <= startMin || step <= 0) return [];

  const offsetMinutes = getTimezoneOffsetMinutes(schedule.timezone || "Asia/Kolkata");
  const slots: GeneratedSlot[] = [];
  const stepMs = step * 60 * 1000;

  for (let cur = startMin; cur + step <= endMin; cur += step) {
    const h = Math.floor(cur / 60);
    const min = cur % 60;
    const utcMs = Date.UTC(y, m - 1, d, h, min, 0) - offsetMinutes * 60 * 1000;
    const slotDate = new Date(utcMs);
    // Hide slots in the past
    if (slotDate.getTime() <= now.getTime()) continue;
    const iso = slotDate.toISOString();
    const label = `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
    const isBooked = Array.isArray(booked)
      ? booked.some((b) => intervalsOverlap(utcMs, utcMs + stepMs, b.startMs, b.endMs))
      : booked.has(iso);
    slots.push({ iso, label, booked: isBooked });
  }

  return slots;
}
