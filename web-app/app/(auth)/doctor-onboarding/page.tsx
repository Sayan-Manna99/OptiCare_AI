import Link from "next/link";
import { ShieldAlert, ArrowLeft, Stethoscope } from "lucide-react";
import DoctorOnboardingForm from "./onboarding-form";

export const dynamic = "force-dynamic";

export default function DoctorOnboardingPage() {
  const isEnabled = !!process.env.DOCTOR_INVITE_CODE?.trim();

  return (
    <div
      data-role="doctor"
      className="eyedoc-auth-shell rounded-3xl p-7 sm:p-9 shadow-xl space-y-6"
      style={{
        backgroundColor: "#FFFFFF",
        border: "1px solid rgba(196,124,85,0.35)",
        borderTop: "5px solid #C47C55",
      }}
    >
      <div className="space-y-3">
        <span
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
          style={{ backgroundColor: "rgba(196,124,85,0.14)", color: "#8C4F2F" }}
        >
          <Stethoscope className="h-3.5 w-3.5" style={{ color: "#C47C55" }} />
          Invite-Gated Onboarding
        </span>
        <h1 className="text-3xl font-black tracking-tight" style={{ color: "#123C3A" }}>
          Doctor Onboarding
        </h1>
        <p className="text-sm leading-relaxed" style={{ color: "rgba(18,60,58,0.75)" }}>
          Controlled onboarding for authorized EyeDoc clinician accounts. Self-entered
          qualifications are marked <strong>unverified</strong> until independently reviewed.
        </p>
      </div>

      {!isEnabled ? (
        <div className="space-y-5">
          <div
            className="p-5 rounded-2xl space-y-2.5"
            style={{
              backgroundColor: "rgba(196,124,85,0.1)",
              border: "1px solid rgba(196,124,85,0.4)",
            }}
          >
            <div
              className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider"
              style={{ color: "#8C4F2F" }}
            >
              <ShieldAlert className="h-4 w-4 shrink-0" style={{ color: "#C47C55" }} />
              <h2>Invite Onboarding Disabled</h2>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: "#123C3A" }}>
              Public users cannot self-assign doctor privileges. Set{" "}
              <code>DOCTOR_INVITE_CODE</code> in <code>web-app/.env.local</code> to enable
              controlled doctor onboarding.
            </p>
          </div>

          <Link
            href="/doctor-login"
            className="inline-flex items-center gap-2 text-sm font-bold underline"
            style={{ color: "#123C3A" }}
          >
            <ArrowLeft className="h-4 w-4" /> Back to Doctor Login
          </Link>
        </div>
      ) : (
        <DoctorOnboardingForm />
      )}
    </div>
  );
}
