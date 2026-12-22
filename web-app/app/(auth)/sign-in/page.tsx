import Link from "next/link";
import { HeartPulse, Stethoscope, ArrowRight } from "lucide-react";

export default function SignInPortalSelector() {
  return (
    <div
      className="rounded-3xl p-7 sm:p-9 shadow-xl space-y-6"
      style={{
        backgroundColor: "#FFFFFF",
        border: "1px solid rgba(18,60,58,0.16)",
        borderTop: "5px solid #123C3A",
      }}
    >
      <div className="space-y-2">
        <h1 className="text-3xl font-black tracking-tight" style={{ color: "#123C3A" }}>
          Sign In to EyeDoc
        </h1>
        <p className="text-sm leading-relaxed" style={{ color: "rgba(18,60,58,0.75)" }}>
          Select your role to continue. EyeDoc enforces strict server-side role verification for
          both patient and doctor logins.
        </p>
      </div>

      <div className="space-y-4">
        <Link
          href="/patient-login"
          className="block rounded-2xl p-5 transition-all hover:shadow-md group"
          style={{
            backgroundColor: "rgba(36,107,98,0.06)",
            border: "1.5px solid rgba(36,107,98,0.35)",
          }}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: "#246B62" }}
              >
                <HeartPulse className="h-5 w-5" style={{ color: "#F3EEE3" }} />
              </div>
              <div>
                <h2 className="text-base font-bold" style={{ color: "#123C3A" }}>
                  Patient Login
                </h2>
                <p className="text-xs" style={{ color: "rgba(18,60,58,0.72)" }}>
                  Access OCT screening, history, PDF reports &amp; booking
                </p>
              </div>
            </div>
            <ArrowRight
              className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1"
              style={{ color: "#246B62" }}
            />
          </div>
        </Link>

        <Link
          href="/doctor-login"
          className="block rounded-2xl p-5 transition-all hover:shadow-md group"
          style={{
            backgroundColor: "rgba(196,124,85,0.08)",
            border: "1.5px solid rgba(196,124,85,0.45)",
          }}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className="h-11 w-11 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: "#C47C55" }}
              >
                <Stethoscope className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-base font-bold" style={{ color: "#123C3A" }}>
                  Doctor Login
                </h2>
                <p className="text-xs" style={{ color: "rgba(18,60,58,0.72)" }}>
                  Review shared scans, notes, reports &amp; consultations
                </p>
              </div>
            </div>
            <ArrowRight
              className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1"
              style={{ color: "#C47C55" }}
            />
          </div>
        </Link>
      </div>

      <div
        className="pt-5 border-t flex flex-wrap justify-between gap-3 text-xs"
        style={{ borderColor: "#e6e0d4", color: "rgba(18,60,58,0.75)" }}
      >
        <Link href="/sign-up" className="font-bold underline" style={{ color: "#246B62" }}>
          New Patient? Register
        </Link>
        <Link href="/doctor-onboarding" className="font-bold underline" style={{ color: "#C47C55" }}>
          Doctor Onboarding (Invite)
        </Link>
      </div>
    </div>
  );
}
