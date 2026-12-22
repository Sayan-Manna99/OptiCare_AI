"use server";

import crypto from "crypto";
import { headers } from "next/headers";
import { ObjectId } from "mongodb";
import { getAuth } from "../better-auth/auth";
import { connectToDB } from "../db/mongoose";
import { PatientProfile } from "../models/patient-profile.model";
import { DoctorProfile } from "../models/doctor-profile.model";
import { getDashboardPathForRole, normalizeRole } from "../auth/roles";
import {
  DoctorOnboardingSchema,
  SignInSchema,
  SignUpSchema,
  type DoctorOnboardingFormData,
  type SignInFormData,
  type SignUpFormData,
} from "../validations/auth.validation";

function extractErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object") {
    const err = error as {
      body?: { message?: unknown; code?: unknown };
      message?: unknown;
      code?: unknown;
    };
    const msg =
      typeof err.body?.message === "string" && err.body.message.trim()
        ? err.body.message
        : typeof err.message === "string" && err.message.trim()
          ? err.message
          : "";
    if (msg.toLowerCase().includes("already exists") || err.body?.code === "USER_ALREADY_EXISTS") {
      return "An account with this email already exists. Please sign in instead.";
    }
    if (
      msg.toLowerCase().includes("invalid email or password") ||
      err.body?.code === "INVALID_EMAIL_OR_PASSWORD"
    ) {
      return "Invalid email or password.";
    }
    if (msg.toLowerCase().includes("serverselectionerror") || msg.toLowerCase().includes("econnrefused")) {
      return "Database is currently unreachable. Please check MongoDB connectivity and try again.";
    }
    if (msg) return msg;
  }
  return fallback;
}

function safeInviteCodeEqual(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Public patient registration.
 * Role is always forced to "patient" (both by Better Auth `input: false` and explicitly).
 */
export const signUpWithEmail = async (data: SignUpFormData) => {
  const parsed = SignUpSchema.safeParse(data);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid registration details.",
    };
  }

  try {
    const auth = await getAuth();
    const response = await auth.api.signUpEmail({
      body: {
        email: parsed.data.email,
        password: parsed.data.password,
        name: parsed.data.name,
      },
    });

    if (!response?.user?.id) {
      return { success: false, message: "Could not complete registration." };
    }

    // Persist initial PatientProfile document in MongoDB
    await connectToDB();
    await PatientProfile.findOneAndUpdate(
      { userId: response.user.id },
      {
        $setOnInsert: {
          userId: response.user.id,
          fullName: parsed.data.name,
        },
      },
      { upsert: true, new: true },
    );

    // Optional welcome email (never blocks or breaks signup)
    if (
      process.env.INNGEST_EVENT_KEY &&
      process.env.RESEND_API_KEY &&
      process.env.NEXT_PUBLIC_APP_URL
    ) {
      try {
        const { inngest } = await import("../inngest/client");
        await inngest.send({
          name: "app/user.created",
          data: { name: parsed.data.name, email: parsed.data.email },
        });
      } catch (emailErr) {
        console.warn("Optional welcome email event skipped:", extractErrorMessage(emailErr, "Unknown error"));
      }
    }

    return {
      success: true,
      role: "patient" as const,
      redirectTo: getDashboardPathForRole("patient"),
      message: "Patient account created successfully.",
    };
  } catch (error: unknown) {
    console.error("sign up failed:", extractErrorMessage(error, "Sign up failed"));
    return {
      success: false,
      message: extractErrorMessage(error, "Registration failed. Please try again."),
    };
  }
};

/**
 * Controlled doctor onboarding.
 * Requires server-side DOCTOR_INVITE_CODE env var verified with constant-time comparison.
 * Self-entered qualifications always start with verificationStatus: "unverified".
 */
export const registerDoctorWithInvite = async (data: DoctorOnboardingFormData) => {
  const configuredInvite = process.env.DOCTOR_INVITE_CODE?.trim();
  if (!configuredInvite) {
    return {
      success: false,
      message:
        "Doctor self-onboarding is disabled because DOCTOR_INVITE_CODE is not configured on the server. Use the development seed script or configure the invite code locally.",
    };
  }

  const parsed = DoctorOnboardingSchema.safeParse(data);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid doctor onboarding details.",
    };
  }

  if (!safeInviteCodeEqual(parsed.data.inviteCode, configuredInvite)) {
    return {
      success: false,
      message: "Invalid doctor invite code.",
    };
  }

  let createdUserId: string | null = null;
  let dbRef: Awaited<ReturnType<typeof connectToDB>>["connection"]["db"] | null = null;

  try {
    const reqHeaders = await headers();
    const auth = await getAuth();
    const response = await auth.api.signUpEmail({
      body: {
        email: parsed.data.email,
        password: parsed.data.password,
        name: parsed.data.name,
      },
      headers: reqHeaders,
    });

    if (!response?.user?.id) {
      return { success: false, message: "Could not create doctor account." };
    }

    createdUserId = response.user.id;
    const mongoose = await connectToDB();
    const db = mongoose.connection.db;
    if (!db) {
      throw new Error("Database connection unavailable during doctor onboarding.");
    }
    dbRef = db;

    const userFilter = ObjectId.isValid(createdUserId)
      ? { $or: [{ _id: new ObjectId(createdUserId) }, { id: createdUserId }] }
      : { id: createdUserId };
    const userRefFilter = ObjectId.isValid(createdUserId)
      ? { $or: [{ userId: new ObjectId(createdUserId) }, { userId: createdUserId }] }
      : { userId: createdUserId };

    // Remove any pre-promotion session created by signUpEmail while role was still "patient".
    await db.collection("session").deleteMany(userRefFilter);

    // Elevate role server-side ONLY after valid invite code verification.
    const roleUpdate = await db.collection("user").updateOne(userFilter, {
      $set: { role: "doctor", updatedAt: new Date() },
    });
    if (roleUpdate.matchedCount !== 1) {
      throw new Error("Could not assign doctor role to the newly created account.");
    }

    await DoctorProfile.findOneAndUpdate(
      { userId: createdUserId },
      {
        $set: {
          userId: createdUserId,
          fullName: parsed.data.name,
          email: parsed.data.email,
          specialization: parsed.data.specialization,
          qualifications: parsed.data.qualifications,
          experienceYears: parsed.data.experienceYears,
          hospitalOrClinic: parsed.data.hospitalOrClinic,
          consultationAvailability: parsed.data.consultationAvailability,
          bio: parsed.data.bio || "",
          // Always unverified until independently verified by an administrator
          verificationStatus: "unverified",
        },
      },
      { upsert: true, new: true, runValidators: true },
    );

    // Issue a FRESH, correctly authorized doctor session AFTER role="doctor" and profile exist.
    const freshSignIn = await auth.api.signInEmail({
      body: {
        email: parsed.data.email,
        password: parsed.data.password,
      },
      headers: reqHeaders,
    });
    if (!freshSignIn?.user?.id || normalizeRole((freshSignIn.user as { role?: unknown }).role) !== "doctor") {
      throw new Error("Could not initialize an authorized doctor session.");
    }

    return {
      success: true,
      role: "doctor" as const,
      redirectTo: getDashboardPathForRole("doctor"),
      message: "Doctor account created. Profile status is unverified pending independent review.",
    };
  } catch (error: unknown) {
    // Roll back partial onboarding so no unintended patient account is left behind.
    if (createdUserId) {
      try {
        const db = dbRef ?? (await connectToDB()).connection.db;
        if (db) {
          const userFilter = ObjectId.isValid(createdUserId)
            ? { $or: [{ _id: new ObjectId(createdUserId) }, { id: createdUserId }] }
            : { id: createdUserId };
          const userRefFilter = ObjectId.isValid(createdUserId)
            ? { $or: [{ userId: new ObjectId(createdUserId) }, { userId: createdUserId }] }
            : { userId: createdUserId };
          await db.collection("session").deleteMany(userRefFilter);
          await db.collection("account").deleteMany(userRefFilter);
          await db.collection("doctor_profiles").deleteMany({ userId: createdUserId });
          await db.collection("user").deleteMany(userFilter);
        }
      } catch (rollbackErr) {
        console.error("Doctor onboarding rollback failed:", extractErrorMessage(rollbackErr, "Unknown rollback error"));
      }
    }

    console.error("doctor onboarding failed:", extractErrorMessage(error, "Onboarding failed"));
    return {
      success: false,
      message: extractErrorMessage(error, "Could not complete doctor onboarding."),
    };
  }
};

/**
 * Shared Better Auth email/password sign-in with optional strict server-side role verification.
 * When `expectedRole` is specified and does not match the database user role, the newly
 * created session is immediately invalidated so no wrong-role session persists.
 */
export const signInWithEmail = async (
  data: SignInFormData,
  expectedRole?: "patient" | "doctor",
) => {
  const parsed = SignInSchema.safeParse(data);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "Invalid email or password format.",
    };
  }

  try {
    const reqHeaders = await headers();
    const auth = await getAuth();
    const response = await auth.api.signInEmail({
      body: {
        email: parsed.data.email,
        password: parsed.data.password,
      },
      headers: reqHeaders,
    });

    if (!response?.user?.id) {
      return { success: false, message: "Invalid email or password." };
    }

    const role = normalizeRole((response.user as { role?: unknown }).role);

    if (expectedRole && role !== expectedRole) {
      // Immediately revoke the session so no mismatched role cookie or DB session survives.
      try {
        await auth.api.signOut({ headers: reqHeaders });
      } catch {
        // Fallback DB cleanup below guarantees revocation even if header cookies differ.
      }
      if (response.token) {
        try {
          const mongoose = await connectToDB();
          await mongoose.connection.db?.collection("session").deleteOne({ token: response.token });
        } catch {
          // Non-fatal; response below still blocks access.
        }
      }

      if (expectedRole === "doctor") {
        return {
          success: false,
          code: "ROLE_MISMATCH" as const,
          actualRole: role,
          message:
            "This account is registered as a Patient, not a Doctor. Please sign in through the Patient Login page (/patient-login), or register a doctor account via /doctor-onboarding using an authorized invite code.",
        };
      }
      return {
        success: false,
        code: "ROLE_MISMATCH" as const,
        actualRole: role,
        message:
          "This account is registered as a Doctor, not a Patient. Please sign in through the Doctor Login page (/doctor-login).",
      };
    }

    return {
      success: true,
      role,
      redirectTo: getDashboardPathForRole(role),
      message: "Signed in successfully.",
    };
  } catch (error: unknown) {
    console.error("sign in failed:", extractErrorMessage(error, "Sign in failed"));
    return {
      success: false,
      message: extractErrorMessage(error, "Invalid email or password."),
    };
  }
};

export const signInPatient = async (data: SignInFormData) => signInWithEmail(data, "patient");
export const signInDoctor = async (data: SignInFormData) => signInWithEmail(data, "doctor");

export const signOut = async () => {
  try {
    const auth = await getAuth();
    await auth.api.signOut({
      headers: await headers(),
    });
    return { success: true };
  } catch (error: unknown) {
    console.error("sign out failed:", extractErrorMessage(error, "Could not sign out"));
    return { success: false, message: "Could not sign out." };
  }
};
