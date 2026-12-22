"use client";

import { useState } from "react";
import Link from "next/link";
import { SubmitHandler, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import InputField from "@/components/form/InputField";
import { registerDoctorWithInvite } from "@/lib/actions/auth.actions";
import {
  DoctorOnboardingSchema,
  type DoctorOnboardingFormData,
} from "@/lib/validations/auth.validation";

export default function DoctorOnboardingForm() {
  const router = useRouter();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DoctorOnboardingFormData>({
    defaultValues: {
      inviteCode: "",
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      specialization: "",
      qualifications: "",
      experienceYears: 0,
      hospitalOrClinic: "",
      consultationAvailability: "",
      bio: "",
    },
    resolver: zodResolver(DoctorOnboardingSchema),
    mode: "onBlur",
  });

  const onSubmit: SubmitHandler<DoctorOnboardingFormData> = async (data) => {
    setErrorMsg(null);
    try {
      const result = await registerDoctorWithInvite(data);
      if (!result.success) {
        setErrorMsg(result.message || "Doctor onboarding failed.");
        toast.error(result.message || "Doctor onboarding failed.");
        return;
      }
      toast.success(result.message || "Doctor account created.");
      router.push("/dashboard");
      router.refresh();
    } catch {
      const fallback = "An unexpected error occurred during doctor onboarding.";
      setErrorMsg(fallback);
      toast.error(fallback);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {errorMsg ? (
        <div
          role="alert"
          className="rounded-xl p-3 text-xs font-medium text-red-800 bg-red-50 border border-red-200"
        >
          {errorMsg}
        </div>
      ) : null}

      <InputField
        name="inviteCode"
        label="Authorized Invite Code"
        placeholder="Enter server-issued invite code"
        type="password"
        register={register}
        error={errors.inviteCode}
      />

      <InputField
        name="name"
        label="Full Name"
        placeholder="Dr. Full Name"
        register={register}
        error={errors.name}
      />

      <InputField
        name="email"
        label="Email Address"
        placeholder="doctor@example.com"
        type="email"
        register={register}
        error={errors.email}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <InputField
          name="password"
          label="Password"
          placeholder="Min 8 chars, mixed"
          type="password"
          register={register}
          error={errors.password}
        />
        <InputField
          name="confirmPassword"
          label="Confirm Password"
          placeholder="Re-enter password"
          type="password"
          register={register}
          error={errors.confirmPassword}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <InputField
          name="specialization"
          label="Specialization"
          placeholder="e.g. Ophthalmology"
          register={register}
          error={errors.specialization}
        />
        <InputField
          name="experienceYears"
          label="Experience (Years)"
          placeholder="e.g. 5"
          type="number"
          register={register}
          validation={{ valueAsNumber: true }}
          error={errors.experienceYears}
        />
      </div>

      <InputField
        name="qualifications"
        label="Qualifications (Self-Entered)"
        placeholder="e.g. MBBS, MS Ophthalmology"
        register={register}
        error={errors.qualifications}
      />

      <InputField
        name="hospitalOrClinic"
        label="Hospital / Clinic Name"
        placeholder="e.g. EyeDoc Demo Clinic"
        register={register}
        error={errors.hospitalOrClinic}
      />

      <InputField
        name="consultationAvailability"
        label="Consultation Availability"
        placeholder="e.g. Mon-Fri, 10:00 AM - 4:00 PM"
        register={register}
        error={errors.consultationAvailability}
      />

      <div className="space-y-2">
        <label htmlFor="bio" className="form-label block text-sm">
          Profile Description (Optional)
        </label>
        <textarea
          id="bio"
          rows={3}
          placeholder="Brief professional summary..."
          className="w-full px-3 py-3 text-sm rounded-lg transition-all"
          style={{
            backgroundColor: "#FFFFFF",
            border: "1px solid #d5cfc2",
            color: "#123C3A",
          }}
          {...register("bio")}
        />
        {errors.bio ? <p className="text-sm text-red-500">{errors.bio.message}</p> : null}
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="w-full h-12 rounded-xl text-sm font-bold text-white mt-2 transition-opacity hover:opacity-95 disabled:opacity-50"
        style={{ backgroundColor: "#C47C55" }}
      >
        {isSubmitting ? "Creating Authorized Doctor Session..." : "Complete Doctor Onboarding"}
      </Button>

      <div
        className="pt-4 border-t text-center text-xs space-y-2"
        style={{ borderColor: "#e6e0d4", color: "rgba(18,60,58,0.75)" }}
      >
        <p>
          Already registered as a doctor?{" "}
          <Link href="/doctor-login" className="font-bold underline" style={{ color: "#C47C55" }}>
            Doctor Login
          </Link>
        </p>
        <p>
          Registering as a patient?{" "}
          <Link href="/sign-up" className="font-bold underline" style={{ color: "#246B62" }}>
            Patient Sign Up
          </Link>
        </p>
      </div>
    </form>
  );
}
