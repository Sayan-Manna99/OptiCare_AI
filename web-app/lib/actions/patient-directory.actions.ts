"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { connectToDB } from "../db/mongoose";
import { getServerSession } from "../auth/session";
import {
  PatientProfile,
  DoctorProfile,
  PatientDoctorRelationship,
  ScanRecord,
  Appointment,
} from "../models";

const SearchQuerySchema = z.object({
  search: z.string().trim().max(100).optional().default(""),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

const UserIdSchema = z.string().trim().min(1, "Invalid user identifier").max(128);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface AuthorizedPatientItem {
  userId: string;
  fullName: string;
  age: number | null;
  gender: string | null;
  phone: string;
  authorizedAt: string;
  scanCount: number;
  lastScanClass: string | null;
}

/**
 * Lists ONLY patients who have explicitly granted an active sharing relationship
 * (`PatientDoctorRelationship.status === "active"`) to the authenticated doctor.
 */
export async function getAuthorizedPatients(rawParams?: {
  search?: string;
  page?: number;
  limit?: number;
}): Promise<{
  success: boolean;
  items: AuthorizedPatientItem[];
  total: number;
  page: number;
  totalPages: number;
  message?: string;
}> {
  const session = await getServerSession();
  if (!session) {
    return { success: false, items: [], total: 0, page: 1, totalPages: 1, message: "Authentication required." };
  }
  if (session.user.role !== "doctor") {
    return { success: false, items: [], total: 0, page: 1, totalPages: 1, message: "Forbidden: Doctor access only." };
  }

  const parsed = SearchQuerySchema.safeParse(rawParams || {});
  if (!parsed.success) {
    return { success: false, items: [], total: 0, page: 1, totalPages: 1, message: "Invalid search parameters." };
  }

  const { search, page, limit } = parsed.data;

  try {
    await connectToDB();

    const relationships = await PatientDoctorRelationship.find({
      doctorId: session.user.id,
      status: "active",
    })
      .sort({ authorizedAt: -1 })
      .lean();

    if (relationships.length === 0) {
      return { success: true, items: [], total: 0, page, totalPages: 1 };
    }

    const authorizedMap = new Map(
      relationships.map((r) => [r.patientId, r.authorizedAt]),
    );
    const authorizedPatientIds = [...authorizedMap.keys()];

    const profileFilter: Record<string, unknown> = {
      userId: { $in: authorizedPatientIds },
    };

    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      profileFilter.$or = [{ fullName: rx }, { userId: rx }];
    }

    const total = await PatientProfile.countDocuments(profileFilter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const skip = (safePage - 1) * limit;

    const profiles = await PatientProfile.find(profileFilter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const pagePatientIds = profiles.map((p) => p.userId);
    const scanCounts =
      pagePatientIds.length > 0
        ? await ScanRecord.aggregate<{ _id: string; count: number; lastClass: string }>([
            { $match: { patientId: { $in: pagePatientIds } } },
            { $sort: { createdAt: -1 } },
            {
              $group: {
                _id: "$patientId",
                count: { $sum: 1 },
                lastClass: { $first: "$predictedClass" },
              },
            },
          ])
        : [];

    const scanMap = new Map(scanCounts.map((s) => [s._id, s]));

    const items: AuthorizedPatientItem[] = profiles.map((p) => {
      const scanInfo = scanMap.get(p.userId);
      const authAt = authorizedMap.get(p.userId);
      return {
        userId: p.userId,
        fullName: p.fullName,
        age: typeof p.age === "number" ? p.age : null,
        gender: p.gender || null,
        phone: p.phone || "",
        authorizedAt: authAt ? new Date(authAt).toISOString() : new Date().toISOString(),
        scanCount: scanInfo?.count || 0,
        lastScanClass: scanInfo?.lastClass || null,
      };
    });

    return { success: true, items, total, page: safePage, totalPages };
  } catch (error) {
    console.error("Failed to fetch authorized patients:", error);
    return {
      success: false,
      items: [],
      total: 0,
      page: 1,
      totalPages: 1,
      message: "Could not load authorized patients.",
    };
  }
}

/**
 * Fetches a single patient's profile strictly if the doctor has an ACTIVE
 * PatientDoctorRelationship with that patient.
 */
export async function getAuthorizedPatientDetail(patientUserId: string) {
  const session = await getServerSession();
  if (!session) {
    return { success: false, message: "Authentication required." };
  }
  if (session.user.role !== "doctor") {
    return { success: false, message: "Forbidden: Doctor access only." };
  }

  const parsedId = UserIdSchema.safeParse(patientUserId);
  if (!parsedId.success) {
    return { success: false, message: "Invalid patient ID." };
  }

  try {
    await connectToDB();

    const rel = await PatientDoctorRelationship.findOne({
      doctorId: session.user.id,
      patientId: parsedId.data,
      status: "active",
    }).lean();

    if (!rel) {
      return {
        success: false,
        forbidden: true,
        message: "You are not authorized to view this patient's records.",
      };
    }

    const [profile, scanCount, appointmentCount] = await Promise.all([
      PatientProfile.findOne({ userId: parsedId.data }).lean(),
      ScanRecord.countDocuments({ patientId: parsedId.data }),
      Appointment.countDocuments({
        patientId: parsedId.data,
        doctorId: session.user.id,
      }),
    ]);

    if (!profile) {
      return { success: false, message: "Patient profile not found." };
    }

    return {
      success: true,
      patient: {
        userId: profile.userId,
        fullName: profile.fullName,
        age: typeof profile.age === "number" ? profile.age : null,
        gender: profile.gender || null,
        phone: profile.phone || "",
        address: profile.address || "",
        emergencyContact: profile.emergencyContact || "",
        medicalNotes: profile.medicalNotes || "",
        authorizedAt: new Date(rel.authorizedAt).toISOString(),
        consentScope: rel.consentScope,
        scanCount,
        appointmentCount,
      },
    };
  } catch (error) {
    console.error("Failed to fetch authorized patient detail:", error);
    return { success: false, message: "Could not load patient record." };
  }
}

/**
 * Allows an authenticated PATIENT to explicitly authorize a doctor to view their
 * profile and shared care context.
 */
export async function authorizeDoctorAccess(doctorUserId: string) {
  const session = await getServerSession();
  if (!session) {
    return { success: false, message: "Authentication required." };
  }
  if (session.user.role !== "patient") {
    return { success: false, message: "Only patients can manage doctor sharing permissions." };
  }

  const parsedId = UserIdSchema.safeParse(doctorUserId);
  if (!parsedId.success) {
    return { success: false, message: "Invalid doctor ID." };
  }

  try {
    await connectToDB();

    const doctorExists = await DoctorProfile.findOne({ userId: parsedId.data }).lean();
    if (!doctorExists) {
      return { success: false, message: "Doctor profile not found." };
    }

    await PatientDoctorRelationship.findOneAndUpdate(
      { patientId: session.user.id, doctorId: parsedId.data },
      {
        $set: {
          status: "active",
          consentScope: ["profile", "scans", "reports"],
          authorizedAt: new Date(),
          revokedAt: null,
        },
      },
      { upsert: true, new: true },
    );

    revalidatePath("/patient-portal");
    revalidatePath("/patient-portal/doctors");
    revalidatePath(`/patient-portal/doctors/${parsedId.data}`);
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/patients");

    return {
      success: true,
      message: `Profile sharing authorized with ${doctorExists.fullName}.`,
    };
  } catch (error) {
    console.error("Failed to authorize doctor access:", error);
    return { success: false, message: "Could not authorize doctor access." };
  }
}

/**
 * Allows an authenticated PATIENT to revoke a doctor's access immediately.
 */
export async function revokeDoctorAccess(doctorUserId: string) {
  const session = await getServerSession();
  if (!session) {
    return { success: false, message: "Authentication required." };
  }
  if (session.user.role !== "patient") {
    return { success: false, message: "Only patients can revoke doctor sharing permissions." };
  }

  const parsedId = UserIdSchema.safeParse(doctorUserId);
  if (!parsedId.success) {
    return { success: false, message: "Invalid doctor ID." };
  }

  try {
    await connectToDB();

    await PatientDoctorRelationship.findOneAndUpdate(
      { patientId: session.user.id, doctorId: parsedId.data },
      { $set: { status: "revoked", revokedAt: new Date() } },
    );

    revalidatePath("/patient-portal");
    revalidatePath("/patient-portal/doctors");
    revalidatePath(`/patient-portal/doctors/${parsedId.data}`);
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/patients");

    return { success: true, message: "Doctor access revoked." };
  } catch (error) {
    console.error("Failed to revoke doctor access:", error);
    return { success: false, message: "Could not revoke doctor access." };
  }
}
