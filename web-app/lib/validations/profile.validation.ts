import { z } from "zod";

export const PatientProfileUpdateSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must be at most 100 characters"),
  age: z
    .union([
      z.literal(""),
      z.coerce
        .number()
        .int("Age must be a whole number")
        .min(0, "Age cannot be negative")
        .max(130, "Please enter a valid age"),
    ])
    .optional(),
  gender: z
    .enum(["Male", "Female", "Other", "Prefer not to say", ""])
    .optional(),
  phone: z.string().trim().max(30, "Phone number is too long").optional(),
  address: z.string().trim().max(250, "Address is too long").optional(),
  emergencyContact: z.string().trim().max(120, "Emergency contact is too long").optional(),
  medicalNotes: z.string().trim().max(1000, "Medical notes must be at most 1000 characters").optional(),
});

export const DoctorProfileUpdateSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must be at most 100 characters"),
  specialization: z
    .string()
    .trim()
    .min(2, "Specialization is required")
    .max(120, "Specialization is too long"),
  qualifications: z
    .string()
    .trim()
    .min(2, "Qualifications are required")
    .max(200, "Qualifications text is too long"),
  experienceYears: z
    .number({ message: "Experience must be a valid number of years" })
    .int("Experience must be a whole number of years")
    .min(0, "Experience cannot be negative")
    .max(80, "Please enter a valid experience value"),
  hospitalOrClinic: z
    .string()
    .trim()
    .min(2, "Hospital or clinic name is required")
    .max(160, "Hospital or clinic name is too long"),
  consultationAvailability: z
    .string()
    .trim()
    .min(2, "Availability schedule is required")
    .max(200, "Availability text is too long"),
  bio: z.string().trim().max(1000, "Description must be at most 1000 characters").optional(),
});

export type PatientProfileUpdateData = z.infer<typeof PatientProfileUpdateSchema>;
export type DoctorProfileUpdateData = z.infer<typeof DoctorProfileUpdateSchema>;
