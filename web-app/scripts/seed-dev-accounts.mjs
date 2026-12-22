/**
 * Safe, repeatable development seed script for EyeDoc.
 *
 * Creates or updates (idempotently):
 *   1. One synthetic Patient account (role: "patient") + patient_profiles doc
 *   2. One synthetic Doctor account  (role: "doctor")  + doctor_profiles doc
 *      (verificationStatus is ALWAYS set to "unverified")
 *   3. One optional second synthetic Doctor profile if SEED_DOCTOR2_EMAIL/PASSWORD are set
 *   4. One explicit active PatientDoctorRelationship linking the demo patient -> demo doctor
 *
 * Security rules:
 *   - ZERO hardcoded passwords or secrets in this file.
 *   - All credentials must be passed via environment variables at runtime.
 *   - Refuses to run when NODE_ENV === "production".
 */

import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { ObjectId } from "mongodb";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to run dev seed script in production mode.");
  process.exit(1);
}

const envLocalPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envLocalPath)) {
  for (const rawLine of fs.readFileSync(envLocalPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const eq = line.indexOf("=");
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const mongoUri = process.env.SEED_MONGO_DB_URI || process.env.MONGO_DB_URI;
const authSecret = process.env.BETTER_AUTH_SECRET;
const baseURL = process.env.BETTER_AUTH_URL || "http://localhost:3000";

const patientEmail = (process.env.SEED_PATIENT_EMAIL || "").trim().toLowerCase();
const patientPassword = process.env.SEED_PATIENT_PASSWORD || "";
const doctorEmail = (process.env.SEED_DOCTOR_EMAIL || "").trim().toLowerCase();
const doctorPassword = process.env.SEED_DOCTOR_PASSWORD || "";
const doctor2Email = (process.env.SEED_DOCTOR2_EMAIL || "").trim().toLowerCase();
const doctor2Password = process.env.SEED_DOCTOR2_PASSWORD || "";

if (!mongoUri || !authSecret) {
  console.error("Missing MONGO_DB_URI (or SEED_MONGO_DB_URI) or BETTER_AUTH_SECRET.");
  process.exit(1);
}

if (!patientEmail || !patientPassword || !doctorEmail || !doctorPassword) {
  console.error(
    "Missing seed env vars. Provide SEED_PATIENT_EMAIL, SEED_PATIENT_PASSWORD, SEED_DOCTOR_EMAIL, and SEED_DOCTOR_PASSWORD.",
  );
  process.exit(1);
}

if (patientPassword.length < 8 || doctorPassword.length < 8) {
  console.error("Seed passwords must be at least 8 characters long.");
  process.exit(1);
}

async function main() {
  const conn = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
    family: 4,
  });
  const db = conn.connection.db;
  if (!db) throw new Error("MongoDB database handle unavailable.");

  const auth = betterAuth({
    database: mongodbAdapter(db),
    secret: authSecret,
    baseURL,
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: true,
          defaultValue: "patient",
          input: false,
          returned: true,
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: false,
      requireEmailVerification: false,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: false,
    },
  });

  async function ensureAccount({ email, password, name, role }) {
    const existing = await db.collection("user").findOne({ email });
    let userId;

    if (existing) {
      userId = existing.id || String(existing._id);
      console.log(`Account already exists for ${role}: ${email}`);
    } else {
      const created = await auth.api.signUpEmail({
        body: { email, password, name },
      });
      if (!created?.user?.id) {
        throw new Error(`Failed to create ${role} account for ${email}`);
      }
      userId = created.user.id;
      console.log(`Created ${role} account: ${email}`);
    }

    const filter = ObjectId.isValid(userId)
      ? { $or: [{ _id: new ObjectId(userId) }, { id: userId }] }
      : { id: userId };

    await db.collection("user").updateOne(filter, {
      $set: { role, name, updatedAt: new Date() },
    });

    return userId;
  }

  const patientId = await ensureAccount({
    email: patientEmail,
    password: patientPassword,
    name: "Demo Patient",
    role: "patient",
  });

  await db.collection("patient_profiles").updateOne(
    { userId: patientId },
    {
      $set: {
        userId: patientId,
        fullName: "Demo Patient",
        age: 34,
        gender: "Prefer not to say",
        medicalNotes: "Synthetic development test account — no real patient data.",
        updatedAt: new Date(),
      },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true },
  );

  const doctorId = await ensureAccount({
    email: doctorEmail,
    password: doctorPassword,
    name: "Dr. Demo Ophthalmologist",
    role: "doctor",
  });

  await db.collection("doctor_profiles").updateOne(
    { userId: doctorId },
    {
      $set: {
        userId: doctorId,
        fullName: "Dr. Demo Ophthalmologist",
        email: doctorEmail,
        specialization: "Vitreoretinal Ophthalmology",
        qualifications: "Demo Academic Test Profile (Self-Entered)",
        experienceYears: 5,
        hospitalOrClinic: "EyeDoc Academic Demo Clinic",
        consultationAvailability: "Mon-Fri, 10:00 AM - 4:00 PM (Demo)",
        bio: "Synthetic development test doctor account. Credentials are unverified.",
        verificationStatus: "unverified",
        updatedAt: new Date(),
      },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true },
  );

  // Explicitly link demo patient -> demo doctor with active consent for evaluation
  await db.collection("patient_doctor_relationships").updateOne(
    { patientId, doctorId },
    {
      $set: {
        status: "active",
        consentScope: ["profile", "scans", "reports"],
        authorizedAt: new Date(),
        revokedAt: null,
        updatedAt: new Date(),
      },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true },
  );

  if (doctor2Email && doctor2Password && doctor2Password.length >= 8) {
    const doctor2Id = await ensureAccount({
      email: doctor2Email,
      password: doctor2Password,
      name: "Dr. Demo Retina Specialist",
      role: "doctor",
    });

    await db.collection("doctor_profiles").updateOne(
      { userId: doctor2Id },
      {
        $set: {
          userId: doctor2Id,
          fullName: "Dr. Demo Retina Specialist",
          email: doctor2Email,
          specialization: "Medical Retina",
          qualifications: "Demo Academic Test Profile (Self-Entered)",
          experienceYears: 3,
          hospitalOrClinic: "EyeDoc Research Eye Center (Demo)",
          consultationAvailability: "Tue-Sat, 11:00 AM - 5:00 PM (Demo)",
          bio: "Second synthetic doctor profile for demonstrating directory search/filtering.",
          verificationStatus: "unverified",
          updatedAt: new Date(),
        },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true },
    );
  }

  console.log("Phase 3 seed completed (patient, doctor(s), and active demo relationship synced).");
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("Seed failed:", err?.message || err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
