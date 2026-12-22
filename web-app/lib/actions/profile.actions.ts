"use server";

import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { connectToDB } from "../db/mongoose";
import { getServerSession } from "../auth/session";
import { PatientProfile, type IPatientProfile } from "../models/patient-profile.model";
import { DoctorProfile, type IDoctorProfile } from "../models/doctor-profile.model";
import {
  DoctorProfileUpdateSchema,
  PatientProfileUpdateSchema,
  type DoctorProfileUpdateData,
  type PatientProfileUpdateData,
} from "../validations/profile.validation";

async function syncAuthUserName(userId: string, fullName: string) {
  const mongoose = await connectToDB();
  const db = mongoose.connection.db;
  if (!db) return;

  const filter = ObjectId.isValid(userId)
    ? { $or: [{ _id: new ObjectId(userId) }, { id: userId }] }
    : { id: userId };

  // Explicitly update ONLY `name` and `updatedAt` — never role or privilege fields.
  await db.collection("user").updateOne(filter, {
    $set: { name: fullName, updatedAt: new Date() },
  });
}

export async function getOwnPatientProfile(): Promise<{
  success: boolean;
  profile?: {
    userId: string;
    fullName: string;
    email: string;
    role: "patient";
    age: string;
    gender: string;
    phone: string;
    address: string;
    emergencyContact: string;
    medicalNotes: string;
    updatedAt: string | null;
  };
  message?: string;
}> {
  const session = await getServerSession();
  if (!session) {
    return { success: false, message: "Authentication required." };
  }
  if (session.user.role !== "patient") {
    return { success: false, message: "Forbidden: Patient access only." };
  }

  try {
    await connectToDB();
    const doc: IPatientProfile | null = await PatientProfile.findOne({
      userId: session.user.id,
    }).lean();

    return {
      success: true,
      profile: {
        userId: session.user.id,
        fullName: doc?.fullName || session.user.name,
        email: session.user.email,
        role: "patient",
        age: typeof doc?.age === "number" ? String(doc.age) : "",
        gender: doc?.gender || "",
        phone: doc?.phone || "",
        address: doc?.address || "",
        emergencyContact: doc?.emergencyContact || "",
        medicalNotes: doc?.medicalNotes || "",
        updatedAt: doc?.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
      },
    };
  } catch (error) {
    console.error("Failed to load patient profile:", error);
    return { success: false, message: "Could not load patient profile from MongoDB." };
  }
}

export async function updateOwnPatientProfile(rawData: PatientProfileUpdateData) {
  const session = await getServerSession();
  if (!session) {
    return { success: false, message: "Authentication required." };
  }
  if (session.user.role !== "patient") {
    return { success: false, message: "Forbidden: Only patients can update patient profiles." };
  }

  const parsed = PatientProfileUpdateSchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid profile details.",
    };
  }

  try {
    await connectToDB();

    // Explicit field whitelist — userId, role, and email cannot be overwritten.
    const updatePayload: Partial<IPatientProfile> & { userId: string; fullName: string } = {
      userId: session.user.id,
      fullName: parsed.data.fullName,
      phone: parsed.data.phone || "",
      address: parsed.data.address || "",
      emergencyContact: parsed.data.emergencyContact || "",
      medicalNotes: parsed.data.medicalNotes || "",
    };

    const unsetFields: Record<string, string> = {};
    if (typeof parsed.data.age === "number") {
      updatePayload.age = parsed.data.age;
    } else {
      unsetFields.age = "";
    }

    if (parsed.data.gender && parsed.data.gender.length > 0) {
      updatePayload.gender = parsed.data.gender;
    } else {
      unsetFields.gender = "";
    }

    await PatientProfile.findOneAndUpdate(
      { userId: session.user.id },
      {
        $set: updatePayload,
        ...(Object.keys(unsetFields).length > 0 ? { $unset: unsetFields } : {}),
      },
      { upsert: true, new: true, runValidators: true },
    );

    await syncAuthUserName(session.user.id, parsed.data.fullName);

    revalidatePath("/patient-portal");
    revalidatePath("/patient-portal/profile");

    return { success: true, message: "Patient profile saved to MongoDB." };
  } catch (error) {
    console.error("Failed to update patient profile:", error);
    return { success: false, message: "Could not save profile changes. Please try again." };
  }
}

export async function getOwnDoctorProfile(): Promise<{
  success: boolean;
  profile?: {
    userId: string;
    fullName: string;
    email: string;
    role: "doctor";
    specialization: string;
    qualifications: string;
    experienceYears: number;
    hospitalOrClinic: string;
    consultationAvailability: string;
    bio: string;
    verificationStatus: "unverified" | "pending" | "verified";
    updatedAt: string | null;
  };
  message?: string;
}> {
  const session = await getServerSession();
  if (!session) {
    return { success: false, message: "Authentication required." };
  }
  if (session.user.role !== "doctor") {
    return { success: false, message: "Forbidden: Doctor access only." };
  }

  try {
    await connectToDB();
    const doc: IDoctorProfile | null = await DoctorProfile.findOne({
      userId: session.user.id,
    }).lean();

    return {
      success: true,
      profile: {
        userId: session.user.id,
        fullName: doc?.fullName || session.user.name,
        email: session.user.email,
        role: "doctor",
        specialization: doc?.specialization || "",
        qualifications: doc?.qualifications || "",
        experienceYears: typeof doc?.experienceYears === "number" ? doc.experienceYears : 0,
        hospitalOrClinic: doc?.hospitalOrClinic || "",
        consultationAvailability: doc?.consultationAvailability || "",
        bio: doc?.bio || "",
        verificationStatus: doc?.verificationStatus || "unverified",
        updatedAt: doc?.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
      },
    };
  } catch (error) {
    console.error("Failed to load doctor profile:", error);
    return { success: false, message: "Could not load doctor profile from MongoDB." };
  }
}

export async function updateOwnDoctorProfile(rawData: DoctorProfileUpdateData) {
  const session = await getServerSession();
  if (!session) {
    return { success: false, message: "Authentication required." };
  }
  if (session.user.role !== "doctor") {
    return { success: false, message: "Forbidden: Only doctors can update doctor profiles." };
  }

  const parsed = DoctorProfileUpdateSchema.safeParse(rawData);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid doctor profile details.",
    };
  }

  try {
    await connectToDB();

    // Explicit field whitelist — role, userId, email, and verificationStatus CANNOT
    // be altered by the doctor. New documents default verificationStatus to "unverified".
    await DoctorProfile.findOneAndUpdate(
      { userId: session.user.id },
      {
        $set: {
          fullName: parsed.data.fullName,
          specialization: parsed.data.specialization,
          qualifications: parsed.data.qualifications,
          experienceYears: parsed.data.experienceYears,
          hospitalOrClinic: parsed.data.hospitalOrClinic,
          consultationAvailability: parsed.data.consultationAvailability,
          bio: parsed.data.bio || "",
        },
        $setOnInsert: {
          userId: session.user.id,
          email: session.user.email,
          verificationStatus: "unverified",
        },
      },
      { upsert: true, new: true, runValidators: true },
    );

    await syncAuthUserName(session.user.id, parsed.data.fullName);

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings");

    return {
      success: true,
      message:
        "Doctor profile saved to MongoDB. Self-entered qualifications remain unverified pending independent review.",
    };
  } catch (error) {
    console.error("Failed to update doctor profile:", error);
    return { success: false, message: "Could not save doctor profile. Please try again." };
  }
}
