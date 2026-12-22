/* eslint-disable @typescript-eslint/no-explicit-any */
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { connectToDB } from "../db/mongoose";
import { nextCookies } from "better-auth/next-js";

let authInstance: ReturnType<typeof betterAuth> | null = null;

export const getAuth = async () => {
  if (authInstance) return authInstance;

  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) {
    throw new Error(
      "BETTER_AUTH_SECRET is missing. Please configure it in web-app/.env.local.",
    );
  }

  const baseURL = process.env.BETTER_AUTH_URL || "http://localhost:3000";

  const mongoose = await connectToDB();
  const db = mongoose.connection.db;
  if (!db) throw new Error("MongoDB connection not found");

  authInstance = betterAuth({
    database: mongodbAdapter(db as any),
    secret,
    baseURL,
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: true,
          defaultValue: "patient",
          // Critical security safeguard: prevents public registration or client
          // update calls from supplying role="doctor" to escalate privileges.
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
      autoSignIn: true,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
    },
    plugins: [nextCookies()],
  });
  return authInstance;
};
