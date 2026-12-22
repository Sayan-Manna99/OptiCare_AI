"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SubmitHandler, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { SignUpFormData, SignUpSchema } from "@/lib/validations/auth.validation";
import { signUpWithEmail } from "@/lib/actions/auth.actions";
import InputField from "@/components/form/InputField";
import { Button } from "@/components/ui/button";

function SignUp() {
  const router = useRouter();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormData>({
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
    resolver: zodResolver(SignUpSchema),
    mode: "onBlur",
  });

  const onSubmit: SubmitHandler<SignUpFormData> = async (data) => {
    setErrorMsg(null);
    try {
      const result = await signUpWithEmail(data);
      if (!result.success) {
        setErrorMsg(result.message || "Registration failed. Please try again.");
        toast.error(result.message || "Registration failed. Please try again.");
        return;
      }
      toast.success(result.message || "Patient account created.");
      router.push("/patient-portal");
      router.refresh();
    } catch {
      const fallback = "An unexpected error occurred during registration.";
      setErrorMsg(fallback);
      toast.error(fallback);
    }
  };

  return (
    <div
      data-role="patient"
      className="eyedoc-auth-shell rounded-3xl p-7 sm:p-9 shadow-xl"
      style={{
        backgroundColor: "#FFFFFF",
        border: "1px solid rgba(36,107,98,0.28)",
        borderTop: "5px solid #246B62",
      }}
    >
      <div className="mb-7 space-y-3">
        <span
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
          style={{ backgroundColor: "rgba(36,107,98,0.12)", color: "#123C3A" }}
        >
          <UserPlus className="h-3.5 w-3.5" style={{ color: "#246B62" }} />
          Patient Registration
        </span>
        <h1 className="text-3xl font-black tracking-tight" style={{ color: "#123C3A" }}>
          Create Patient Account
        </h1>
        <p className="text-sm leading-relaxed" style={{ color: "rgba(18,60,58,0.75)" }}>
          Public registration creates a standard <strong>Patient</strong> account only. Doctor
          accounts require controlled invite-code onboarding.
        </p>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="mb-5 rounded-xl p-3 text-xs font-medium text-red-800 bg-red-50 border border-red-200"
        >
          {errorMsg}
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <InputField
          name="name"
          label="Full Name"
          placeholder="Enter your full name"
          register={register}
          error={errors.name}
        />
        <InputField
          name="email"
          label="Email Address"
          placeholder="you@example.com"
          type="email"
          register={register}
          error={errors.email}
        />
        <InputField
          name="password"
          label="Password"
          placeholder="Min 8 chars, upper, lower, number, symbol"
          type="password"
          register={register}
          error={errors.password}
        />
        <InputField
          name="confirmPassword"
          label="Confirm Password"
          placeholder="Re-enter your password"
          type="password"
          register={register}
          error={errors.confirmPassword}
        />

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-12 rounded-xl text-sm font-bold text-white mt-2 transition-opacity hover:opacity-95 disabled:opacity-50"
          style={{ backgroundColor: "#246B62" }}
        >
          {isSubmitting ? "Creating Account..." : "Create Patient Account"}
        </Button>
      </form>

      <div
        className="mt-7 pt-5 border-t space-y-2.5 text-center text-xs"
        style={{ borderColor: "#e6e0d4", color: "rgba(18,60,58,0.75)" }}
      >
        <p>
          Already have a patient account?{" "}
          <Link href="/patient-login" className="font-bold underline" style={{ color: "#246B62" }}>
            Patient Login
          </Link>
        </p>
        <p>
          Clinician with an authorized invite code?{" "}
          <Link
            href="/doctor-onboarding"
            className="font-bold underline"
            style={{ color: "#C47C55" }}
          >
            Doctor Onboarding
          </Link>
        </p>
      </div>
    </div>
  );
}

export default SignUp;
