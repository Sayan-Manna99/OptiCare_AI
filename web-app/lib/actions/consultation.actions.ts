"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { connectToDB } from "../db/mongoose";
import { getServerSession } from "../auth/session";
import {
  Appointment,
  DoctorProfile,
  Message,
  Notification,
  PatientProfile,
  ScanRecord,
  type AppointmentStatus,
} from "../models";
import {
  DEFAULT_SCHEDULE,
  formatScheduleSummary,
  generateSlotsForDate,
  intervalsOverlap,
  type BookedInterval,
  type GeneratedSlot,
} from "../consultations/slots";

const ScheduleSchema = z
  .object({
    days: z
      .array(z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]))
      .min(1, "Select at least one available day."),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:mm format."),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:mm format."),
    slotDurationMinutes: z.union([
      z.literal(15),
      z.literal(20),
      z.literal(30),
      z.literal(45),
      z.literal(60),
    ]),
    timezone: z.string().trim().min(2).max(64),
  })
  .refine((v) => v.endTime > v.startTime, {
    message: "End time must be after start time.",
    path: ["endTime"],
  });

const BookingSchema = z.object({
  doctorId: z.string().trim().min(1).max(128),
  scheduledAtISO: z.string().datetime("Please select a valid slot timestamp."),
  reason: z
    .string()
    .trim()
    .min(5, "Please describe the reason for consultation (at least 5 characters).")
    .max(500, "Reason must be at most 500 characters."),
  sharedScanId: z.string().trim().optional().default(""),
});

export async function updateDoctorAvailability(raw: {
  days: string[];
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  timezone: string;
}) {
  const session = await getServerSession();
  if (!session || session.user.role !== "doctor") {
    return { success: false, message: "Doctor authorization required." };
  }

  const parsed = ScheduleSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid availability schedule.",
    };
  }

  try {
    await connectToDB();
    const summary = formatScheduleSummary(parsed.data);
    await DoctorProfile.findOneAndUpdate(
      { userId: session.user.id },
      {
        $set: {
          availabilitySchedule: parsed.data,
          consultationAvailability: summary,
        },
        $setOnInsert: {
          userId: session.user.id,
          fullName: session.user.name,
          email: session.user.email,
          specialization: "Ophthalmology",
          qualifications: "Not set",
          experienceYears: 0,
          hospitalOrClinic: "Not set",
          verificationStatus: "unverified",
        },
      },
      { upsert: true, new: true, runValidators: true },
    );

    revalidatePath("/dashboard/settings");
    revalidatePath(`/patient-portal/doctors/${session.user.id}`);
    return { success: true, message: "Availability schedule saved to MongoDB.", summary };
  } catch (error) {
    console.error("Failed to update availability:", error);
    return { success: false, message: "Could not save availability schedule." };
  }
}

export async function getDoctorAvailableSlots(
  doctorId: string,
  dateStr: string,
): Promise<{
  success: boolean;
  slots: GeneratedSlot[];
  timezone: string;
  durationMinutes: number;
  message?: string;
}> {
  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      slots: [],
      timezone: DEFAULT_SCHEDULE.timezone,
      durationMinutes: 30,
      message: "Authentication required.",
    };
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return {
      success: false,
      slots: [],
      timezone: DEFAULT_SCHEDULE.timezone,
      durationMinutes: 30,
      message: "Please pick a valid date (YYYY-MM-DD).",
    };
  }

  try {
    await connectToDB();
    const doc = await DoctorProfile.findOne({ userId: doctorId.trim() }).lean();
    if (!doc) {
      return {
        success: false,
        slots: [],
        timezone: DEFAULT_SCHEDULE.timezone,
        durationMinutes: 30,
        message: "Doctor not found.",
      };
    }

    const schedule = doc.availabilitySchedule?.days?.length
      ? doc.availabilitySchedule
      : DEFAULT_SCHEDULE;

    const [y, m, d] = dateStr.split("-").map(Number);
    const windowStart = new Date(Date.UTC(y, m - 1, d - 1, 0, 0, 0));
    const windowEnd = new Date(Date.UTC(y, m - 1, d + 2, 0, 0, 0));

    const existing = await Appointment.find({
      doctorId: doc.userId,
      status: { $in: ["pending", "confirmed"] },
      scheduledAt: { $gte: windowStart, $lte: windowEnd },
    })
      .select("scheduledAt durationMinutes")
      .lean();

    const bookedIntervals: BookedInterval[] = existing.map((a) => {
      const startMs = new Date(a.scheduledAt).getTime();
      const durMin = a.durationMinutes || 30;
      return { startMs, endMs: startMs + durMin * 60 * 1000 };
    });
    const slots = generateSlotsForDate(dateStr, schedule, bookedIntervals);

    return {
      success: true,
      slots,
      timezone: schedule.timezone || DEFAULT_SCHEDULE.timezone,
      durationMinutes: schedule.slotDurationMinutes || 30,
    };
  } catch (error) {
    console.error("Failed to load available slots:", error);
    return {
      success: false,
      slots: [],
      timezone: DEFAULT_SCHEDULE.timezone,
      durationMinutes: 30,
      message: "Could not load available slots.",
    };
  }
}

export async function requestAppointment(raw: {
  doctorId: string;
  scheduledAtISO: string;
  reason: string;
  sharedScanId?: string;
}) {
  const session = await getServerSession();
  if (!session || session.user.role !== "patient") {
    return { success: false, message: "Patient authentication required." };
  }

  const parsed = BookingSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid booking details.",
    };
  }

  const slotDate = new Date(parsed.data.scheduledAtISO);
  if (Number.isNaN(slotDate.getTime()) || slotDate.getTime() <= Date.now()) {
    return { success: false, message: "Please select a future consultation slot." };
  }

  try {
    await connectToDB();
    const doctor = await DoctorProfile.findOne({ userId: parsed.data.doctorId }).lean();
    if (!doctor) {
      return { success: false, message: "Doctor profile not found." };
    }

    const schedule = doctor.availabilitySchedule?.days?.length
      ? doctor.availabilitySchedule
      : DEFAULT_SCHEDULE;

    const requestedDurationMin = schedule.slotDurationMinutes || 30;
    const requestedStartMs = slotDate.getTime();
    const requestedEndMs = requestedStartMs + requestedDurationMin * 60 * 1000;
    const windowMs = 24 * 60 * 60 * 1000;

    // Verify no exact match OR duration-overlapping appointment exists before insert
    const nearbyActive = await Appointment.find({
      doctorId: doctor.userId,
      status: { $in: ["pending", "confirmed"] },
      scheduledAt: {
        $gte: new Date(requestedStartMs - windowMs),
        $lte: new Date(requestedEndMs + windowMs),
      },
    })
      .select("scheduledAt durationMinutes")
      .lean();

    const hasConflict = nearbyActive.some((existing) => {
      const existingStartMs = new Date(existing.scheduledAt).getTime();
      const existingEndMs = existingStartMs + (existing.durationMinutes || 30) * 60 * 1000;
      return intervalsOverlap(requestedStartMs, requestedEndMs, existingStartMs, existingEndMs);
    });
    if (hasConflict) {
      return {
        success: false,
        message: "This slot overlaps with an existing booked consultation. Please pick another time.",
      };
    }

    // Optional explicit single-scan sharing (NEVER shares other historical scans!)
    const sharedScanIds: string[] = [];
    let scanObjectId: ObjectId | null = null;
    if (parsed.data.sharedScanId) {
      if (!ObjectId.isValid(parsed.data.sharedScanId)) {
        return { success: false, message: "Invalid selected scan ID." };
      }
      const scan = await ScanRecord.findOne({
        _id: parsed.data.sharedScanId,
        patientId: session.user.id,
      });
      if (!scan) {
        return { success: false, message: "Selected scan not found or not owned by you." };
      }
      if (!scan.sharedWithDoctorIds.includes(doctor.userId)) {
        scan.sharedWithDoctorIds.push(doctor.userId);
      }
      if (scan.reviewStatus === "unshared") {
        scan.reviewStatus = "pending_review";
      }
      await scan.save();
      sharedScanIds.push(String(scan._id));
      scanObjectId = scan._id as unknown as ObjectId;
    }

    const created = await Appointment.create({
      patientId: session.user.id,
      doctorId: doctor.userId,
      scanId: scanObjectId,
      sharedScanIds,
      scheduledAt: slotDate,
      durationMinutes: schedule.slotDurationMinutes || 30,
      timezone: schedule.timezone || DEFAULT_SCHEDULE.timezone,
      status: "pending",
      reason: parsed.data.reason,
    });

    await Notification.create({
      userId: doctor.userId,
      type: "appointment_request",
      title: "New Consultation Request",
      message: `${session.user.name} requested a consultation on ${slotDate.toLocaleString()}.`,
      link: `/consultations/${String(created._id)}`,
      read: false,
    });

    revalidatePath("/patient-portal/consultations");
    revalidatePath("/patient-portal");
    revalidatePath("/dashboard/consultations");
    revalidatePath("/dashboard");

    return {
      success: true,
      appointmentId: String(created._id),
      message: "Consultation request submitted and awaiting doctor confirmation.",
    };
  } catch (error: unknown) {
    const code = (error as { code?: number })?.code;
    if (code === 11000) {
      return {
        success: false,
        message: "This slot was just booked by someone else. Please pick another time.",
      };
    }
    console.error("Appointment request failed:", error);
    return { success: false, message: "Could not submit appointment request." };
  }
}

export async function transitionAppointmentStatus(raw: {
  appointmentId: string;
  action: "confirm" | "reject" | "cancel" | "complete";
  note?: string;
}) {
  const session = await getServerSession();
  if (!session) {
    return { success: false, message: "Authentication required." };
  }

  if (!ObjectId.isValid(raw.appointmentId)) {
    return { success: false, message: "Invalid appointment ID." };
  }

  try {
    await connectToDB();
    const appt = await Appointment.findById(raw.appointmentId);
    if (!appt) {
      return { success: false, message: "Appointment not found." };
    }

    const isPatient = appt.patientId === session.user.id && session.user.role === "patient";
    const isDoctor = appt.doctorId === session.user.id && session.user.role === "doctor";
    if (!isPatient && !isDoctor) {
      return { success: false, message: "Forbidden: You are not a participant of this appointment." };
    }

    const cleanNote = (raw.note || "").trim().slice(0, 2000);
    const notifyUserId = isDoctor ? appt.patientId : appt.doctorId;
    let notifyType:
      | "appointment_confirmed"
      | "appointment_rejected"
      | "appointment_cancelled"
      | "appointment_completed";
    let notifyTitle = "";
    let notifyMsg = "";

    if (raw.action === "confirm") {
      if (!isDoctor) return { success: false, message: "Only the assigned doctor can confirm." };
      if (appt.status !== "pending") {
        return { success: false, message: "Only pending appointments can be confirmed." };
      }
      appt.status = "confirmed";
      // Cryptographically unguessable 192-bit room identifier generated server-side
      if (!appt.meetingRoomId) {
        appt.meetingRoomId = `eyedoc-${crypto.randomBytes(18).toString("base64url")}`;
      }
      notifyType = "appointment_confirmed";
      notifyTitle = "Appointment Confirmed";
      notifyMsg = `${session.user.name} confirmed your consultation scheduled for ${appt.scheduledAt.toLocaleString()}.`;
    } else if (raw.action === "reject") {
      if (!isDoctor) return { success: false, message: "Only the assigned doctor can reject." };
      if (appt.status !== "pending") {
        return { success: false, message: "Only pending appointments can be rejected." };
      }
      appt.status = "rejected";
      appt.rejectionReason = cleanNote;
      notifyType = "appointment_rejected";
      notifyTitle = "Appointment Declined";
      notifyMsg = `${session.user.name} declined your consultation request.`;
    } else if (raw.action === "cancel") {
      if (!["pending", "confirmed"].includes(appt.status)) {
        return { success: false, message: "This appointment can no longer be cancelled." };
      }
      appt.status = "cancelled";
      appt.cancelledByUserId = session.user.id;
      notifyType = "appointment_cancelled";
      notifyTitle = "Appointment Cancelled";
      notifyMsg = `${session.user.name} cancelled the consultation scheduled for ${appt.scheduledAt.toLocaleString()}.`;
    } else if (raw.action === "complete") {
      if (!isDoctor) return { success: false, message: "Only the assigned doctor can complete." };
      if (appt.status !== "confirmed") {
        return { success: false, message: "Only confirmed consultations can be marked completed." };
      }
      appt.status = "completed";
      appt.completedAt = new Date();
      if (cleanNote) {
        appt.consultationNotes = cleanNote;
      }
      notifyType = "appointment_completed";
      notifyTitle = "Consultation Completed";
      notifyMsg = `${session.user.name} marked your consultation as completed.`;
    } else {
      return { success: false, message: "Unsupported action." };
    }

    await appt.save();

    await Notification.create({
      userId: notifyUserId,
      type: notifyType,
      title: notifyTitle,
      message: notifyMsg,
      link: `/consultations/${String(appt._id)}`,
      read: false,
    });

    revalidatePath(`/consultations/${raw.appointmentId}`);
    revalidatePath("/dashboard/consultations");
    revalidatePath("/patient-portal/consultations");
    revalidatePath("/dashboard");
    revalidatePath("/patient-portal");

    return { success: true, status: appt.status, message: `Appointment ${appt.status}.` };
  } catch (error) {
    console.error("Failed to transition appointment:", error);
    return { success: false, message: "Could not update appointment status." };
  }
}

export async function saveConsultationNotes(appointmentId: string, notes: string) {
  const session = await getServerSession();
  if (!session || session.user.role !== "doctor") {
    return { success: false, message: "Only the assigned doctor can save consultation notes." };
  }
  if (!ObjectId.isValid(appointmentId)) {
    return { success: false, message: "Invalid appointment ID." };
  }
  try {
    await connectToDB();
    const appt = await Appointment.findOne({ _id: appointmentId, doctorId: session.user.id });
    if (!appt) {
      return { success: false, message: "Appointment not found or unauthorized." };
    }
    appt.consultationNotes = notes.trim().slice(0, 2000);
    await appt.save();
    revalidatePath(`/consultations/${appointmentId}`);
    return { success: true, message: "Doctor consultation notes saved." };
  } catch {
    return { success: false, message: "Could not save consultation notes." };
  }
}

export interface ConsultationListItem {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  doctorSpecialization: string;
  scheduledAt: string;
  durationMinutes: number;
  timezone: string;
  status: AppointmentStatus;
  reason: string;
  unreadCount: number;
  sharedScanCount: number;
}

export async function listMyAppointments(): Promise<{
  success: boolean;
  items: ConsultationListItem[];
  role?: "patient" | "doctor";
  message?: string;
}> {
  const session = await getServerSession();
  if (!session) {
    return { success: false, items: [], message: "Authentication required." };
  }

  try {
    await connectToDB();
    const filter =
      session.user.role === "doctor"
        ? { doctorId: session.user.id }
        : { patientId: session.user.id };

    const appts = await Appointment.find(filter).sort({ scheduledAt: -1 }).limit(100).lean();
    if (appts.length === 0) {
      return { success: true, items: [], role: session.user.role };
    }

    const patientIds = [...new Set(appts.map((a) => a.patientId))];
    const doctorIds = [...new Set(appts.map((a) => a.doctorId))];
    const apptIds = appts.map((a) => a._id);

    const [patients, doctors, unreadAgg] = await Promise.all([
      PatientProfile.find({ userId: { $in: patientIds } }).lean(),
      DoctorProfile.find({ userId: { $in: doctorIds } }).lean(),
      Message.aggregate<{ _id: ObjectId; count: number }>([
        {
          $match: {
            appointmentId: { $in: apptIds },
            senderId: { $ne: session.user.id },
            readAt: null,
          },
        },
        { $group: { _id: "$appointmentId", count: { $sum: 1 } } },
      ]),
    ]);

    const pMap = new Map(patients.map((p) => [p.userId, p.fullName]));
    const dMap = new Map(doctors.map((d) => [d.userId, d]));
    const uMap = new Map(unreadAgg.map((u) => [String(u._id), u.count]));

    const items: ConsultationListItem[] = appts.map((a) => {
      const doc = dMap.get(a.doctorId);
      return {
        id: String(a._id),
        patientId: a.patientId,
        patientName: pMap.get(a.patientId) || "EyeDoc Patient",
        doctorId: a.doctorId,
        doctorName: doc?.fullName || "EyeDoc Doctor",
        doctorSpecialization: doc?.specialization || "",
        scheduledAt: new Date(a.scheduledAt).toISOString(),
        durationMinutes: a.durationMinutes || 30,
        timezone: a.timezone || DEFAULT_SCHEDULE.timezone,
        status: a.status,
        reason: a.reason,
        unreadCount: uMap.get(String(a._id)) || 0,
        sharedScanCount: (a.sharedScanIds || []).length,
      };
    });

    return { success: true, items, role: session.user.role };
  } catch (error) {
    console.error("Failed to list appointments:", error);
    return { success: false, items: [], message: "Could not load consultations." };
  }
}

export async function getAppointmentDetailAuthorized(appointmentId: string) {
  const session = await getServerSession();
  if (!session) {
    return { success: false, message: "Authentication required." };
  }
  if (!ObjectId.isValid(appointmentId)) {
    return { success: false, message: "Invalid appointment ID." };
  }

  try {
    await connectToDB();
    const appt = await Appointment.findById(appointmentId).lean();
    if (!appt) {
      return { success: false, message: "Appointment not found." };
    }

    const isParticipant =
      appt.patientId === session.user.id || appt.doctorId === session.user.id;
    if (!isParticipant) {
      return {
        success: false,
        forbidden: true,
        message: "Forbidden: You are not a participant of this consultation.",
      };
    }

    const [patient, doctor] = await Promise.all([
      PatientProfile.findOne({ userId: appt.patientId }).lean(),
      DoctorProfile.findOne({ userId: appt.doctorId }).lean(),
    ]);

    // Fetch ONLY explicitly shared scans that remain actively shared with the doctor
    let sharedScans: Array<{
      id: string;
      fileName: string;
      predictedClass: string;
      confidence: number;
      reviewStatus: string;
      createdAt: string;
    }> = [];

    if (appt.sharedScanIds && appt.sharedScanIds.length > 0) {
      const scanFilter =
        session.user.role === "doctor"
          ? {
              _id: { $in: appt.sharedScanIds.filter((id) => ObjectId.isValid(id)) },
              patientId: appt.patientId,
              sharedWithDoctorIds: session.user.id,
            }
          : {
              _id: { $in: appt.sharedScanIds.filter((id) => ObjectId.isValid(id)) },
              patientId: session.user.id,
            };
      const scans = await ScanRecord.find(scanFilter).lean();
      sharedScans = scans.map((s) => ({
        id: String(s._id),
        fileName: s.fileName,
        predictedClass: s.predictedClass,
        confidence: s.confidence,
        reviewStatus: s.reviewStatus,
        createdAt: s.createdAt ? new Date(s.createdAt).toISOString() : new Date().toISOString(),
      }));
    }

    return {
      success: true,
      viewerRole: session.user.role,
      viewerId: session.user.id,
      appointment: {
        id: String(appt._id),
        patientId: appt.patientId,
        patientName: patient?.fullName || "EyeDoc Patient",
        doctorId: appt.doctorId,
        doctorName: doctor?.fullName || "EyeDoc Doctor",
        doctorSpecialization: doctor?.specialization || "",
        doctorClinic: doctor?.hospitalOrClinic || "",
        scheduledAt: new Date(appt.scheduledAt).toISOString(),
        durationMinutes: appt.durationMinutes || 30,
        timezone: appt.timezone || DEFAULT_SCHEDULE.timezone,
        status: appt.status,
        reason: appt.reason,
        rejectionReason: appt.rejectionReason || "",
        consultationNotes: appt.consultationNotes || "",
        hasMeetingRoom: Boolean(appt.meetingRoomId),
        completedAt: appt.completedAt ? new Date(appt.completedAt).toISOString() : null,
        sharedScans,
      },
    };
  } catch (error) {
    console.error("Failed to load appointment detail:", error);
    return { success: false, message: "Could not load consultation details." };
  }
}

export async function listOwnNotifications() {
  const session = await getServerSession();
  if (!session) {
    return { success: false, items: [], unreadCount: 0 };
  }
  try {
    await connectToDB();
    const [items, unreadCount] = await Promise.all([
      Notification.find({ userId: session.user.id }).sort({ createdAt: -1 }).limit(30).lean(),
      Notification.countDocuments({ userId: session.user.id, read: false }),
    ]);
    return {
      success: true,
      unreadCount,
      items: items.map((n) => ({
        id: String(n._id),
        type: n.type,
        title: n.title,
        message: n.message,
        link: n.link,
        read: n.read,
        createdAt: n.createdAt ? new Date(n.createdAt).toISOString() : new Date().toISOString(),
      })),
    };
  } catch {
    return { success: false, items: [], unreadCount: 0 };
  }
}

export async function markNotificationRead(id: string) {
  const session = await getServerSession();
  if (!session || !ObjectId.isValid(id)) return { success: false };
  await connectToDB();
  await Notification.updateOne({ _id: id, userId: session.user.id }, { $set: { read: true } });
  revalidatePath("/notifications");
  return { success: true };
}

export async function markAllNotificationsRead() {
  const session = await getServerSession();
  if (!session) return { success: false };
  await connectToDB();
  await Notification.updateMany({ userId: session.user.id, read: false }, { $set: { read: true } });
  revalidatePath("/notifications");
  return { success: true };
}
