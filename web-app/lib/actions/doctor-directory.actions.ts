"use server";

import { z } from "zod";
import { connectToDB } from "../db/mongoose";
import { getServerSession } from "../auth/session";
import { DoctorProfile, PatientDoctorRelationship } from "../models";

const DoctorQuerySchema = z.object({
  search: z.string().trim().max(100).optional().default(""),
  specialization: z.string().trim().max(100).optional().default(""),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface PublicDoctorItem {
  userId: string;
  fullName: string;
  specialization: string;
  qualifications: string;
  experienceYears: number;
  hospitalOrClinic: string;
  consultationAvailability: string;
  bio: string;
  verificationStatus: "unverified" | "pending" | "verified";
  isAuthorizedByPatient: boolean;
}

/**
 * Public directory of MongoDB-backed DoctorProfile entries for authenticated users.
 * Never exposes internal auth secrets or patient data.
 */
export async function listDoctors(rawParams?: {
  search?: string;
  specialization?: string;
  page?: number;
  limit?: number;
}): Promise<{
  success: boolean;
  items: PublicDoctorItem[];
  specializations: string[];
  total: number;
  page: number;
  totalPages: number;
  message?: string;
}> {
  const session = await getServerSession();
  if (!session) {
    return {
      success: false,
      items: [],
      specializations: [],
      total: 0,
      page: 1,
      totalPages: 1,
      message: "Authentication required.",
    };
  }

  const parsed = DoctorQuerySchema.safeParse(rawParams || {});
  if (!parsed.success) {
    return {
      success: false,
      items: [],
      specializations: [],
      total: 0,
      page: 1,
      totalPages: 1,
      message: "Invalid search filters.",
    };
  }

  const { search, specialization, page, limit } = parsed.data;

  try {
    await connectToDB();

    const filter: Record<string, unknown> = {};
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { fullName: rx },
        { specialization: rx },
        { hospitalOrClinic: rx },
        { qualifications: rx },
      ];
    }
    if (specialization && specialization !== "all") {
      filter.specialization = specialization;
    }

    const [total, allSpecs] = await Promise.all([
      DoctorProfile.countDocuments(filter),
      DoctorProfile.distinct("specialization"),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const skip = (safePage - 1) * limit;

    const docs = await DoctorProfile.find(filter)
      .sort({ fullName: 1 })
      .skip(skip)
      .limit(limit)
      .select(
        "userId fullName specialization qualifications experienceYears hospitalOrClinic consultationAvailability bio verificationStatus",
      )
      .lean();

    let authorizedSet = new Set<string>();
    if (session.user.role === "patient" && docs.length > 0) {
      const rels = await PatientDoctorRelationship.find({
        patientId: session.user.id,
        doctorId: { $in: docs.map((d) => d.userId) },
        status: "active",
      })
        .select("doctorId")
        .lean();
      authorizedSet = new Set(rels.map((r) => r.doctorId));
    }

    const items: PublicDoctorItem[] = docs.map((d) => ({
      userId: d.userId,
      fullName: d.fullName,
      specialization: d.specialization,
      qualifications: d.qualifications,
      experienceYears: d.experienceYears,
      hospitalOrClinic: d.hospitalOrClinic,
      consultationAvailability: d.consultationAvailability,
      bio: d.bio || "",
      verificationStatus: d.verificationStatus || "unverified",
      isAuthorizedByPatient: authorizedSet.has(d.userId),
    }));

    return {
      success: true,
      items,
      specializations: allSpecs.filter(Boolean).sort(),
      total,
      page: safePage,
      totalPages,
    };
  } catch (error) {
    console.error("Failed to list doctors:", error);
    return {
      success: false,
      items: [],
      specializations: [],
      total: 0,
      page: 1,
      totalPages: 1,
      message: "Could not load doctor directory.",
    };
  }
}

export async function getDoctorPublicProfile(doctorUserId: string): Promise<{
  success: boolean;
  doctor?: PublicDoctorItem;
  message?: string;
}> {
  const session = await getServerSession();
  if (!session) {
    return { success: false, message: "Authentication required." };
  }

  try {
    await connectToDB();
    const doc = await DoctorProfile.findOne({ userId: doctorUserId.trim() })
      .select(
        "userId fullName specialization qualifications experienceYears hospitalOrClinic consultationAvailability bio verificationStatus",
      )
      .lean();

    if (!doc) {
      return { success: false, message: "Doctor profile not found." };
    }

    let isAuthorizedByPatient = false;
    if (session.user.role === "patient") {
      const rel = await PatientDoctorRelationship.findOne({
        patientId: session.user.id,
        doctorId: doc.userId,
        status: "active",
      }).lean();
      isAuthorizedByPatient = !!rel;
    }

    return {
      success: true,
      doctor: {
        userId: doc.userId,
        fullName: doc.fullName,
        specialization: doc.specialization,
        qualifications: doc.qualifications,
        experienceYears: doc.experienceYears,
        hospitalOrClinic: doc.hospitalOrClinic,
        consultationAvailability: doc.consultationAvailability,
        bio: doc.bio || "",
        verificationStatus: doc.verificationStatus || "unverified",
        isAuthorizedByPatient,
      },
    };
  } catch (error) {
    console.error("Failed to load doctor profile:", error);
    return { success: false, message: "Could not load doctor profile." };
  }
}
