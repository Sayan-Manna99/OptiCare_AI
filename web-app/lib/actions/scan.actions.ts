"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { connectToDB } from "../db/mongoose";
import { getServerSession } from "../auth/session";
import { DoctorProfile, Notification, PatientProfile, Report, ScanRecord } from "../models";

const ReviewInputSchema = z.object({
  scanId: z.string().trim().min(1),
  clinicalNotes: z
    .string()
    .trim()
    .min(5, "Please enter review notes (at least 5 characters).")
    .max(2000, "Review notes must be at most 2000 characters."),
  furtherAssessmentRecommended: z.boolean(),
});

export interface SerializedScanDetail {
  id: string;
  patientId: string;
  patientName: string;
  uploadedByUserId: string;
  fileName: string;
  mimeType: string;
  modelName: string;
  modelVersion: string;
  mlStatus: "ok" | "uncertain";
  predictedClass: string;
  topClass?: string;
  confidence: number;
  probabilities: {
    CNV: number;
    DME: number;
    DRUSEN: number;
    NORMAL: number;
  } | null;
  warnings: string[];
  disclaimer: string;
  sharedWithDoctorIds: string[];
  reviewStatus: "unshared" | "pending_review" | "reviewed";
  hasImage: boolean;
  createdAt: string;
  report: {
    reportCode: string;
    reviewType: "ai_only" | "doctor_reviewed";
    status: "draft" | "reviewed" | "finalized";
    reviewedByName?: string;
    reviewedAt: string | null;
    furtherAssessmentRecommended: boolean;
    clinicalNotes: string;
  } | null;
}

export async function getScanByIdAuthorized(scanId: string): Promise<{
  success: boolean;
  forbidden?: boolean;
  scan?: SerializedScanDetail;
  viewerRole?: "patient" | "doctor";
  message?: string;
}> {
  const session = await getServerSession();
  if (!session) {
    return { success: false, message: "Authentication required." };
  }

  if (!ObjectId.isValid(scanId)) {
    return { success: false, message: "Invalid scan identifier." };
  }

  try {
    await connectToDB();
    const scan = await ScanRecord.findById(scanId).lean();
    if (!scan) {
      return { success: false, message: "Screening record not found." };
    }

    const isOwner = scan.patientId === session.user.id;
    const isAuthorizedDoctor =
      session.user.role === "doctor" &&
      (scan.uploadedByUserId === session.user.id ||
        scan.sharedWithDoctorIds.includes(session.user.id));

    if (!isOwner && !isAuthorizedDoctor) {
      return {
        success: false,
        forbidden: true,
        message: "You are not authorized to access this screening record.",
      };
    }

    const [patientProfile, report] = await Promise.all([
      PatientProfile.findOne({ userId: scan.patientId }).lean(),
      Report.findOne({ scanId: scan._id }).sort({ reviewType: -1, updatedAt: -1 }).lean(),
    ]);

    return {
      success: true,
      viewerRole: session.user.role,
      scan: {
        id: String(scan._id),
        patientId: scan.patientId,
        patientName: patientProfile?.fullName || "EyeDoc Patient",
        uploadedByUserId: scan.uploadedByUserId,
        fileName: scan.fileName,
        mimeType: scan.mimeType || "image/png",
        modelName: scan.modelName || "MobileNetV3Large",
        modelVersion: scan.modelVersion || "1.0.0",
        mlStatus: scan.mlStatus || "ok",
        predictedClass: scan.predictedClass,
        topClass: scan.topClass,
        confidence: scan.confidence,
        probabilities: scan.probabilities || null,
        warnings: Array.isArray(scan.warnings) ? scan.warnings : [],
        disclaimer: scan.disclaimer,
        sharedWithDoctorIds: scan.sharedWithDoctorIds || [],
        reviewStatus: scan.reviewStatus || "unshared",
        hasImage: Boolean(scan.gridFsFileId),
        createdAt: scan.createdAt ? new Date(scan.createdAt).toISOString() : new Date().toISOString(),
        report: report
          ? {
              reportCode: report.reportCode,
              reviewType: report.reviewType === "doctor_reviewed" ? "doctor_reviewed" : "ai_only",
              status: report.status,
              reviewedByName: report.reviewedByName,
              reviewedAt: report.reviewedAt ? new Date(report.reviewedAt).toISOString() : null,
              furtherAssessmentRecommended: Boolean(report.furtherAssessmentRecommended),
              clinicalNotes: report.clinicalNotes || "",
            }
          : null,
      },
    };
  } catch (error) {
    console.error("Failed to fetch scan detail:", error);
    return { success: false, message: "Could not load screening record." };
  }
}

export async function listOwnScans(rawParams?: { page?: number; limit?: number }) {
  const session = await getServerSession();
  if (!session) {
    return { success: false, items: [], total: 0, page: 1, totalPages: 1, message: "Authentication required." };
  }

  const page = Math.max(1, Number(rawParams?.page || 1));
  const limit = Math.min(50, Math.max(1, Number(rawParams?.limit || 10)));

  try {
    await connectToDB();
    const filter = { patientId: session.user.id };
    const total = await ScanRecord.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);

    const scans = await ScanRecord.find(filter)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * limit)
      .limit(limit)
      .lean();

    const scanIds = scans.map((s) => s._id);
    const reports =
      scanIds.length > 0
        ? await Report.find({ scanId: { $in: scanIds } })
            .sort({ reviewType: -1, updatedAt: -1 })
            .lean()
        : [];
    const reportMap = new Map<string, { reportCode: string; reviewType: string }>();
    for (const r of reports) {
      const k = String(r.scanId);
      if (!reportMap.has(k)) {
        reportMap.set(k, { reportCode: r.reportCode, reviewType: r.reviewType });
      }
    }

    return {
      success: true,
      total,
      page: safePage,
      totalPages,
      items: scans.map((s) => {
        const rep = reportMap.get(String(s._id));
        return {
          id: String(s._id),
          fileName: s.fileName,
          predictedClass: s.predictedClass,
          confidence: s.confidence,
          reviewStatus: s.reviewStatus,
          sharedCount: (s.sharedWithDoctorIds || []).length,
          reportCode: rep?.reportCode || null,
          reportType: rep?.reviewType || null,
          createdAt: s.createdAt ? new Date(s.createdAt).toISOString() : new Date().toISOString(),
        };
      }),
    };
  } catch (error) {
    console.error("Failed to list own scans:", error);
    return {
      success: false,
      items: [],
      total: 0,
      page: 1,
      totalPages: 1,
      message: "Could not load scan history.",
    };
  }
}

export async function shareScanWithDoctor(scanId: string, doctorId: string) {
  const session = await getServerSession();
  if (!session || session.user.role !== "patient") {
    return { success: false, message: "Only patients can share their scans." };
  }
  if (!ObjectId.isValid(scanId) || !doctorId.trim()) {
    return { success: false, message: "Invalid scan or doctor identifier." };
  }

  try {
    await connectToDB();
    const [scan, doctor] = await Promise.all([
      ScanRecord.findOne({ _id: scanId, patientId: session.user.id }),
      DoctorProfile.findOne({ userId: doctorId.trim() }).lean(),
    ]);
    if (!scan) {
      return { success: false, message: "Scan record not found or unauthorized." };
    }
    if (!doctor) {
      return { success: false, message: "Doctor profile not found." };
    }

    if (!scan.sharedWithDoctorIds.includes(doctor.userId)) {
      scan.sharedWithDoctorIds.push(doctor.userId);
    }
    if (scan.reviewStatus === "unshared") {
      scan.reviewStatus = "pending_review";
    }
    await scan.save();

    revalidatePath(`/result/${scanId}`);
    revalidatePath("/patient-portal/scans");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/screenings");

    return { success: true, message: `Scan explicitly shared with ${doctor.fullName}.` };
  } catch (error) {
    console.error("Failed to share scan:", error);
    return { success: false, message: "Could not share scan with doctor." };
  }
}

export async function unshareScanWithDoctor(scanId: string, doctorId: string) {
  const session = await getServerSession();
  if (!session || session.user.role !== "patient") {
    return { success: false, message: "Only patients can revoke scan sharing." };
  }
  if (!ObjectId.isValid(scanId) || !doctorId.trim()) {
    return { success: false, message: "Invalid scan or doctor identifier." };
  }

  try {
    await connectToDB();
    const scan = await ScanRecord.findOne({ _id: scanId, patientId: session.user.id });
    if (!scan) {
      return { success: false, message: "Scan record not found or unauthorized." };
    }

    scan.sharedWithDoctorIds = scan.sharedWithDoctorIds.filter((id) => id !== doctorId.trim());
    if (scan.sharedWithDoctorIds.length === 0 && scan.reviewStatus === "pending_review") {
      scan.reviewStatus = "unshared";
    }
    await scan.save();

    revalidatePath(`/result/${scanId}`);
    revalidatePath("/patient-portal/scans");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/screenings");

    return { success: true, message: "Doctor access to this scan revoked." };
  } catch (error) {
    console.error("Failed to unshare scan:", error);
    return { success: false, message: "Could not revoke scan sharing." };
  }
}

export async function listDoctorSharedScans() {
  const session = await getServerSession();
  if (!session || session.user.role !== "doctor") {
    return { success: false, items: [], message: "Doctor authorization required." };
  }

  try {
    await connectToDB();
    const scans = await ScanRecord.find({
      $or: [
        { sharedWithDoctorIds: session.user.id },
        { uploadedByUserId: session.user.id },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const patientIds = [...new Set(scans.map((s) => s.patientId))];
    const profiles =
      patientIds.length > 0
        ? await PatientProfile.find({ userId: { $in: patientIds } }).lean()
        : [];
    const profileMap = new Map(profiles.map((p) => [p.userId, p.fullName]));

    return {
      success: true,
      items: scans.map((s) => ({
        id: String(s._id),
        patientId: s.patientId,
        patientName: profileMap.get(s.patientId) || "EyeDoc Patient",
        fileName: s.fileName,
        predictedClass: s.predictedClass,
        confidence: s.confidence,
        reviewStatus: s.reviewStatus,
        createdAt: s.createdAt ? new Date(s.createdAt).toISOString() : new Date().toISOString(),
      })),
    };
  } catch (error) {
    console.error("Failed to list doctor shared scans:", error);
    return { success: false, items: [], message: "Could not load shared screenings." };
  }
}

export async function submitDoctorReview(rawInput: {
  scanId: string;
  clinicalNotes: string;
  furtherAssessmentRecommended: boolean;
}) {
  const session = await getServerSession();
  if (!session || session.user.role !== "doctor") {
    return { success: false, message: "Doctor authorization required." };
  }

  const parsed = ReviewInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid review input.",
    };
  }

  if (!ObjectId.isValid(parsed.data.scanId)) {
    return { success: false, message: "Invalid scan identifier." };
  }

  try {
    await connectToDB();
    const scan = await ScanRecord.findById(parsed.data.scanId);
    if (!scan) {
      return { success: false, message: "Scan record not found." };
    }

    const isAuthorized =
      scan.uploadedByUserId === session.user.id ||
      scan.sharedWithDoctorIds.includes(session.user.id);
    if (!isAuthorized) {
      return { success: false, message: "Forbidden: This scan has not been shared with you." };
    }

    const docProfile = await DoctorProfile.findOne({ userId: session.user.id }).lean();
    const reviewerName = docProfile?.fullName || session.user.name;
    const now = new Date();

    // Keep original AI prediction immutable inside ScanRecord; store review separately in Report.
    let report = await Report.findOne({ scanId: scan._id, reviewType: "doctor_reviewed" });
    if (report) {
      report.doctorId = session.user.id;
      report.reviewedByName = reviewerName;
      report.clinicalNotes = parsed.data.clinicalNotes;
      report.furtherAssessmentRecommended = parsed.data.furtherAssessmentRecommended;
      report.status = "finalized";
      report.reviewedAt = now;
      report.finalizedAt = now;
      await report.save();
    } else {
      const code = `EYE-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      report = await Report.create({
        reportCode: code,
        scanId: scan._id,
        patientId: scan.patientId,
        doctorId: session.user.id,
        reviewedByName: reviewerName,
        status: "finalized",
        reviewType: "doctor_reviewed",
        furtherAssessmentRecommended: parsed.data.furtherAssessmentRecommended,
        summary: `AI screening class: ${scan.predictedClass} (${(scan.confidence * 100).toFixed(2)}% confidence). Reviewed by ${reviewerName}.`,
        clinicalNotes: parsed.data.clinicalNotes,
        disclaimer: scan.disclaimer,
        reviewedAt: now,
        finalizedAt: now,
      });
    }

    scan.reviewStatus = "reviewed";
    await scan.save();

    // Notify patient that their screening was reviewed and a finalized PDF report is available.
    await Notification.insertMany([
      {
        userId: scan.patientId,
        type: "screening_reviewed",
        title: "Retinal Screening Reviewed",
        message: `${reviewerName} completed a clinical review of your OCT screening (${scan.fileName}).`,
        link: `/result/${parsed.data.scanId}`,
        read: false,
      },
      {
        userId: scan.patientId,
        type: "report_available",
        title: "Doctor-Reviewed Report Available",
        message: `Report ${report.reportCode} is ready to download as a PDF.`,
        link: `/result/${parsed.data.scanId}`,
        read: false,
      },
    ]);

    revalidatePath(`/result/${parsed.data.scanId}`);
    revalidatePath(`/dashboard/screenings/${parsed.data.scanId}`);
    revalidatePath("/dashboard/screenings");
    revalidatePath("/dashboard/reports");
    revalidatePath("/dashboard");
    revalidatePath("/patient-portal");
    revalidatePath("/patient-portal/scans");
    revalidatePath("/notifications");

    return {
      success: true,
      reportCode: report.reportCode,
      message: "Doctor review saved and doctor-reviewed report finalized.",
    };
  } catch (error) {
    console.error("Failed to submit doctor review:", error);
    return { success: false, message: "Could not save doctor review." };
  }
}

export async function listAvailableDoctorsForSharing() {
  const session = await getServerSession();
  if (!session || session.user.role !== "patient") {
    return { success: false, doctors: [] };
  }
  try {
    await connectToDB();
    const docs = await DoctorProfile.find({})
      .sort({ fullName: 1 })
      .select("userId fullName specialization hospitalOrClinic verificationStatus")
      .lean();
    return {
      success: true,
      doctors: docs.map((d) => ({
        userId: d.userId,
        fullName: d.fullName,
        specialization: d.specialization,
        hospitalOrClinic: d.hospitalOrClinic,
        verificationStatus: d.verificationStatus || "unverified",
      })),
    };
  } catch {
    return { success: false, doctors: [] };
  }
}
