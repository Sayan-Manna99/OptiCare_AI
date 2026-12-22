"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SubmitHandler, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { HeartPulse, ShieldAlert, ArrowRight, ShieldCheck } from "lucide-react";
import { SignInSchema, type SignInFormData } from "@/lib/validations/auth.validation";
import { signInPatient } from "@/lib/actions/auth.actions";
import InputField from "@/components/form/InputField";
import { Button } from "@/components/ui/button";

export default function PatientLoginPage() {
  const router = useRouter();
  const [roleMismatchMsg, setRoleMismatchMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInFormData>({
    defaultValues: { email: "", password: "" },
    resolver: zodResolver(SignInSchema),
    mode: "onBlur",
  });

  const onSubmit: SubmitHandler<SignInFormData> = async (data) => {
    setRoleMismatchMsg(null);
    setErrorMsg(null);
    try {
      const result = await signInPatient(data);
      if (!result.success) {
        if ("code" in result && result.code === "ROLE_MISMATCH") {
          setRoleMismatchMsg(result.message);
        } else {
          setErrorMsg(result.message || "Invalid email or password.");
        }
        toast.error(result.message || "Patient sign in failed.");
        return;
      }
      toast.success("Signed in as Patient.");
      router.push("/patient-portal");
      router.refresh();
    } catch {
      const fallback = "An unexpected error occurred during sign in.";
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
          <HeartPulse className="h-3.5 w-3.5" style={{ color: "#246B62" }} />
          Patient Access
        </span>
        <h1 className="text-3xl font-black tracking-tight" style={{ color: "#123C3A" }}>
          Patient Login
        </h1>
        <p className="text-sm leading-relaxed" style={{ color: "rgba(18,60,58,0.75)" }}>
          Sign in with your registered EyeDoc patient account to upload retinal OCT scans, view
          history, and book doctor consultations.
        </p>
      </div>

      {roleMismatchMsg ? (
        <div
          role="alert"
          className="mb-5 rounded-2xl p-4 space-y-2.5 text-sm"
          style={{
            backgroundColor: "rgba(36,107,98,0.08)",
            border: "1px solid rgba(36,107,98,0.35)",
            color: "#123C3A",
          }}
        >
          <div className="flex items-start gap-2.5 font-semibold" style={{ color: "#123C3A" }}>
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" style={{ color: "#246B62" }} />
            <span>Doctor Account Detected</span>
          </div>
          <p className="text-xs leading-relaxed">{roleMismatchMsg}</p>
          <Link
            href="/doctor-login"
            className="inline-flex items-center gap-1.5 text-xs font-bold underline"
            style={{ color: "#C47C55" }}
          >
            Go to Doctor Login <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          className="mb-5 rounded-xl p-3 text-xs font-medium text-red-800 bg-red-50 border border-red-200"
        >
          {errorMsg}
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <InputField
          name="email"
          label="Email Address"
          placeholder="patient@example.com"
          type="email"
          register={register}
          error={errors.email}
        />

        <InputField
          name="password"
          label="Password"
          placeholder="Enter your password"
          type="password"
          register={register}
          error={errors.password}
        />

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-12 rounded-xl text-sm font-bold text-white transition-opacity hover:opacity-95 disabled:opacity-50"
          style={{ backgroundColor: "#246B62" }}
        >
          {isSubmitting ? "Verifying Patient Role..." : "Sign In to Patient Portal"}
        </Button>
      </form>

      <div
        className="mt-7 pt-5 border-t space-y-2.5 text-center text-xs"
        style={{ borderColor: "#e6e0d4", color: "rgba(18,60,58,0.75)" }}
      >
        <p>
          New patient?{" "}
          <Link href="/sign-up" className="font-bold underline" style={{ color: "#246B62" }}>
            Create a Patient Account
          </Link>
        </p>
        <p>
          Are you a doctor?{" "}
          <Link href="/doctor-login" className="font-bold underline" style={{ color: "#C47C55" }}>
            Switch to Doctor Login
          </Link>
        </p>
        <div
          className="flex items-center justify-center gap-1.5 pt-2 text-[11px]"
          style={{ color: "rgba(18,60,58,0.58)" }}
        >
          <ShieldCheck className="h-3.5 w-3.5" style={{ color: "#246B62" }} />
          <span>Server-verified Better Auth session &amp; role check</span>
        </div>
      </div>
    </div>
  );
}
