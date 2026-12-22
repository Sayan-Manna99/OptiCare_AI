import { z } from "zod";

export const SignUpSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(100, "Full name must be at most 100 characters"),
    email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must be at most 128 characters")
      .regex(/[A-Z]/, "Must include at least one uppercase letter")
      .regex(/[a-z]/, "Must include at least one lowercase letter")
      .regex(/[0-9]/, "Must include at least one number")
      .regex(/[^A-Za-z0-9]/, "Must include at least one special character"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

export const SignInSchema = z.object({
  email: z.string().trim().email("Please enter a valid email").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const DoctorOnboardingSchema = z
  .object({
    inviteCode: z.string().trim().min(1, "Doctor invite code is required"),
    name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(100, "Full name must be at most 100 characters"),
    email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must be at most 128 characters")
      .regex(/[A-Z]/, "Must include at least one uppercase letter")
      .regex(/[a-z]/, "Must include at least one lowercase letter")
      .regex(/[0-9]/, "Must include at least one number")
      .regex(/[^A-Za-z0-9]/, "Must include at least one special character"),
    confirmPassword: z.string(),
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
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

export type SignUpFormData = z.infer<typeof SignUpSchema>;
export type SignInFormData = z.infer<typeof SignInSchema>;
export type DoctorOnboardingFormData = z.infer<typeof DoctorOnboardingSchema>;
