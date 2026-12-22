import Link from "next/link";
import {
  Eye,
  ScanLine,
  FileText,
  ShieldCheck,
  Stethoscope,
  MessageSquare,
  CalendarClock,
  HeartPulse,
  CheckCircle2,
  Lock,
  ArrowRight,
  Info,
} from "lucide-react";
import { getServerSession } from "@/lib/auth/session";
import LandingActions from "@/components/landing/LandingActions";

export const dynamic = "force-dynamic";

const workflowSteps = [
  {
    step: "01",
    title: "Upload Grayscale OCT",
    desc: "Authenticated patients upload a JPG, PNG, or WEBP retinal OCT scan (up to 10 MB). Color photos and blank images are automatically filtered.",
    icon: ScanLine,
  },
  {
    step: "02",
    title: "AI-Assisted Screening",
    desc: "The FastAPI service runs the preserved MobileNetV3Large model across 4 categories and flags confidence below 65% as uncertain.",
    icon: Eye,
  },
  {
    step: "03",
    title: "Store & Share With Consent",
    desc: "Scans save privately in MongoDB GridFS. Patients download PDF reports and explicitly share selected scans with a chosen doctor.",
    icon: ShieldCheck,
  },
  {
    step: "04",
    title: "Doctor Review & Consultation",
    desc: "Doctors inspect shared scans, add independent review notes, finalize PDF reports, confirm appointments, and chat privately.",
    icon: Stethoscope,
  },
];

const conditions = [
  {
    code: "CNV",
    title: "Choroidal Neovascularization",
    desc: "A screening category associated with abnormal blood vessel growth beneath the retina. Requires timely ophthalmologist evaluation.",
  },
  {
    code: "DME",
    title: "Diabetic Macular Edema",
    desc: "A screening category associated with retinal fluid accumulation near the macula. Always confirm clinically with a specialist.",
  },
  {
    code: "DRUSEN",
    title: "Retinal Drusen",
    desc: "Small deposits under the retina often monitored during routine eye care. Clinical imaging determines significance.",
  },
  {
    code: "NORMAL",
    title: "Normal Retinal OCT",
    desc: "No abnormal screening category predicted by the model. Continue periodic eye examinations because AI models can miss conditions.",
  },
];

export default async function LandingPage() {
  const session = await getServerSession();
  const isAuthenticated = !!session?.user;
  const userRole = session?.user?.role ?? null;

  return (
    <div style={{ backgroundColor: "#F3EEE3", color: "#123C3A" }} className="min-h-screen">
      {/* NAVBAR */}
      <nav
        className="sticky top-0 z-50 border-b backdrop-blur-md"
        style={{ backgroundColor: "#123C3A", borderColor: "rgba(243,238,227,0.14)" }}
      >
        <div className="container mx-auto px-4 sm:px-6 flex items-center justify-between h-16 gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div
              className="h-9 w-9 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: "#246B62" }}
            >
              <Eye className="h-5 w-5" style={{ color: "#F3EEE3" }} />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold" style={{ color: "#F3EEE3" }}>
                EyeDoc
              </p>
              <p className="text-[10px]" style={{ color: "rgba(243,238,227,0.68)" }}>
                Retinal OCT Platform
              </p>
            </div>
          </Link>

          <div
            className="hidden lg:flex items-center gap-6 text-xs font-semibold"
            style={{ color: "rgba(243,238,227,0.78)" }}
          >
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#conditions" className="hover:text-white transition-colors">
              Conditions
            </a>
            <a href="#consultation" className="hover:text-white transition-colors">
              Consultation
            </a>
            <a href="#roles" className="hover:text-white transition-colors">
              Portals
            </a>
            <a href="#about" className="hover:text-white transition-colors">
              About
            </a>
          </div>

          <LandingActions isAuthenticated={isAuthenticated} role={userRole} type="navbar" />
        </div>
      </nav>

      {/* HERO */}
      <section
        className="relative py-16 md:py-24"
        style={{ backgroundColor: "#123C3A", color: "#F3EEE3" }}
      >
        <div className="container mx-auto px-4 sm:px-6 text-center max-w-4xl">
          <span
            className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold mb-6 border"
            style={{
              backgroundColor: "rgba(196,124,85,0.16)",
              borderColor: "rgba(196,124,85,0.45)",
              color: "#F3EEE3",
            }}
          >
            Final-Year B.Tech CSE Project Prototype
          </span>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black leading-[1.1] tracking-tight mb-6">
            AI-Based <span style={{ color: "#C47C55" }}>Retinal Disease Detection</span> and Online
            Doctor Consultation
          </h1>

          <p
            className="text-base sm:text-lg max-w-2xl mx-auto mb-10 leading-relaxed"
            style={{ color: "rgba(243,238,227,0.82)" }}
          >
            A unified healthcare platform connecting grayscale retinal OCT screening support,
            consent-scoped medical records, downloadable PDF reports, and doctor-led online
            consultations.
          </p>

          <LandingActions isAuthenticated={isAuthenticated} role={userRole} type="hero" />

          <div
            className="grid grid-cols-2 md:grid-cols-4 gap-4 text-left pt-4 border-t"
            style={{ borderColor: "rgba(243,238,227,0.14)" }}
          >
            {[
              { label: "Classification Model", value: "MobileNetV3Large" },
              { label: "OCT Categories", value: "4 Retinal Classes" },
              { label: "Confidence Gate", value: "65% Threshold" },
              { label: "Model Evaluation", value: "Pending Test Set" },
            ].map((item) => (
              <div key={item.label} className="pt-4">
                <p className="text-base font-bold" style={{ color: "#F3EEE3" }}>
                  {item.value}
                </p>
                <p className="text-xs mt-0.5" style={{ color: "rgba(243,238,227,0.62)" }}>
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW EYEDOC WORKS */}
      <section id="how-it-works" className="py-20">
        <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: "#246B62" }}>
              Clinical Workflow
            </p>
            <h2 className="text-3xl md:text-4xl font-black tracking-tight">How EyeDoc Works</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {workflowSteps.map((item) => (
              <div
                key={item.step}
                className="bg-white rounded-2xl p-6 border shadow-sm space-y-3"
                style={{ borderColor: "rgba(18,60,58,0.12)" }}
              >
                <div className="flex items-center justify-between">
                  <div
                    className="h-10 w-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: "rgba(36,107,98,0.12)", color: "#246B62" }}
                  >
                    <item.icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-black" style={{ color: "#C47C55" }}>
                    {item.step}
                  </span>
                </div>
                <h3 className="text-base font-bold">{item.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: "rgba(18,60,58,0.75)" }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI RETINAL SCREENING & CONDITIONS */}
      <section
        id="conditions"
        className="py-20 border-y"
        style={{ backgroundColor: "#FFFFFF", borderColor: "rgba(18,60,58,0.1)" }}
      >
        <div className="container mx-auto px-4 sm:px-6 max-w-6xl space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p
                className="text-xs font-bold uppercase tracking-widest mb-2"
                style={{ color: "#C47C55" }}
              >
                AI Retinal Screening
              </p>
              <h2 className="text-3xl md:text-4xl font-black tracking-tight">
                Supported Retinal OCT Categories
              </h2>
              <p className="text-sm mt-3 leading-relaxed" style={{ color: "rgba(18,60,58,0.75)" }}>
                Expects grayscale retinal Optical Coherence Tomography (OCT) scans resized to
                160×160. Model confidence is never interpreted as disease severity or a confirmed
                clinical diagnosis.
              </p>
            </div>
            <Link
              href={isAuthenticated ? "/scan" : "/patient-login"}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white shrink-0"
              style={{ backgroundColor: "#246B62" }}
            >
              Try OCT Screening <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {conditions.map((c) => (
              <div
                key={c.code}
                className="rounded-2xl p-6 border space-y-2.5"
                style={{ backgroundColor: "#F3EEE3", borderColor: "rgba(18,60,58,0.12)" }}
              >
                <span
                  className="inline-block text-[11px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md text-white"
                  style={{ backgroundColor: c.code === "NORMAL" ? "#246B62" : "#123C3A" }}
                >
                  {c.code}
                </span>
                <h3 className="text-base font-bold">{c.title}</h3>
                <p className="text-xs leading-relaxed" style={{ color: "rgba(18,60,58,0.78)" }}>
                  {c.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ONLINE DOCTOR CONSULTATION */}
      <section id="consultation" className="py-20">
        <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-5">
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#246B62" }}>
                Online Doctor Consultation
              </p>
              <h2 className="text-3xl md:text-4xl font-black tracking-tight">
                Structured, Consent-First Patient–Doctor Care
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: "rgba(18,60,58,0.78)" }}>
                Patients keep complete ownership of every retinal scan. Profile authorization does
                not automatically expose images—each OCT scan is shared or revoked explicitly.
              </p>
              <ul className="space-y-3 text-sm">
                {[
                  { icon: CalendarClock, text: "Doctor availability schedules & overlap-safe booking" },
                  { icon: MessageSquare, text: "Private appointment-scoped messaging with read tracking" },
                  { icon: FileText, text: "Separate doctor review notes & downloadable PDF reports" },
                  { icon: ShieldCheck, text: "Server-verified roles and unguessable room identifiers" },
                ].map((row) => (
                  <li key={row.text} className="flex items-center gap-3">
                    <row.icon className="h-4 w-4 shrink-0" style={{ color: "#C47C55" }} />
                    <span>{row.text}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              className="rounded-2xl p-8 text-white space-y-5"
              style={{ backgroundColor: "#123C3A" }}
            >
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "#C47C55" }}>
                Consultation Lifecycle
              </p>
              <div className="space-y-3 text-sm">
                {[
                  "Pending — Patient selects open slot & optional single scan",
                  "Confirmed — Doctor accepts & private room ID is generated",
                  "Active Care — Private chat & shared scan review (provider-gated video)",
                  "Completed — Doctor consultation notes saved to persistent history",
                ].map((line, idx) => (
                  <div
                    key={line}
                    className="flex items-start gap-3 p-3 rounded-xl"
                    style={{ backgroundColor: "rgba(243,238,227,0.07)" }}
                  >
                    <span className="font-black text-xs mt-0.5" style={{ color: "#C47C55" }}>
                      {idx + 1}.
                    </span>
                    <span style={{ color: "rgba(243,238,227,0.9)" }}>{line}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ROLE SELECTION */}
      <section
        id="roles"
        className="py-20 border-t"
        style={{ backgroundColor: "#FFFFFF", borderColor: "rgba(18,60,58,0.1)" }}
      >
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: "#246B62" }}>
              Platform Access
            </p>
            <h2 className="text-3xl md:text-4xl font-black tracking-tight">Choose Your Portal</h2>
            <p className="text-sm mt-2" style={{ color: "rgba(18,60,58,0.75)" }}>
              Separate login pages enforce strict server-side role checks for patients and doctors.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {/* Patient Portal Card */}
            <div
              className="rounded-2xl p-8 border flex flex-col justify-between gap-6"
              style={{
                backgroundColor: "#F3EEE3",
                borderColor: "rgba(36,107,98,0.3)",
                borderTop: "4px solid #246B62",
              }}
            >
              <div className="space-y-4">
                <div
                  className="h-12 w-12 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: "#246B62" }}
                >
                  <HeartPulse className="h-6 w-6" style={{ color: "#F3EEE3" }} />
                </div>
                <h3 className="text-2xl font-bold">Patient Portal</h3>
                <p className="text-sm leading-relaxed" style={{ color: "rgba(18,60,58,0.78)" }}>
                  Upload grayscale OCT scans, download reports, control sharing per scan, and book
                  doctor consultations.
                </p>
                <ul className="space-y-2 text-sm">
                  {[
                    "Persistent GridFS-backed screening history",
                    "Downloadable AI-only & doctor-reviewed PDFs",
                    "Explicit scan sharing & revocation",
                    "Doctor discovery & appointment booking",
                  ].map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: "#246B62" }} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2.5">
                <Link
                  href="/patient-login"
                  className="flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm text-white transition-opacity hover:opacity-95"
                  style={{ backgroundColor: "#246B62" }}
                >
                  <Lock className="h-4 w-4" /> Patient Login
                </Link>
                <Link
                  href="/sign-up"
                  className="block text-center text-xs font-bold underline"
                  style={{ color: "#246B62" }}
                >
                  New patient? Create a Patient Account
                </Link>
              </div>
            </div>

            {/* Doctor Portal Card */}
            <div
              className="rounded-2xl p-8 border flex flex-col justify-between gap-6"
              style={{
                backgroundColor: "#F3EEE3",
                borderColor: "rgba(196,124,85,0.4)",
                borderTop: "4px solid #C47C55",
              }}
            >
              <div className="space-y-4">
                <div
                  className="h-12 w-12 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: "#C47C55" }}
                >
                  <Stethoscope className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-2xl font-bold">Doctor Workspace</h3>
                <p className="text-sm leading-relaxed" style={{ color: "rgba(18,60,58,0.78)" }}>
                  Manage authorized patients, review explicitly shared OCT scans, record clinical
                  notes, and conduct consultations.
                </p>
                <ul className="space-y-2 text-sm">
                  {[
                    "Invite-gated controlled doctor onboarding",
                    "Consent-scoped patient & shared review queue",
                    "Independent notes & reviewed PDF reports",
                    "Availability schedules & consultation history",
                  ].map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: "#C47C55" }} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2.5">
                <Link
                  href="/doctor-login"
                  className="flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm text-white transition-opacity hover:opacity-95"
                  style={{ backgroundColor: "#C47C55" }}
                >
                  <Lock className="h-4 w-4" /> Doctor Login
                </Link>
                <Link
                  href="/doctor-onboarding"
                  className="block text-center text-xs font-bold underline"
                  style={{ color: "#C47C55" }}
                >
                  Doctor Onboarding (Authorized Invite Code)
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="py-16">
        <div className="container mx-auto px-4 sm:px-6 max-w-4xl">
          <div
            className="rounded-2xl p-6 sm:p-8 border flex items-start gap-4"
            style={{ backgroundColor: "#FFFFFF", borderColor: "rgba(18,60,58,0.14)" }}
          >
            <Info className="h-5 w-5 shrink-0 mt-0.5" style={{ color: "#C47C55" }} />
            <div className="space-y-2 text-sm leading-relaxed" style={{ color: "rgba(18,60,58,0.8)" }}>
              <h2 className="text-lg font-bold" style={{ color: "#123C3A" }}>
                About EyeDoc &amp; Academic Scope
              </h2>
              <p>
                <strong>EyeDoc – AI-Based Retinal Disease Detection and Online Doctor Consultation
                Platform</strong> is a final-year B.Tech Computer Science and Engineering project
                built with Next.js, Better Auth, MongoDB Atlas, GridFS, FastAPI, TensorFlow
                (MobileNetV3Large), and pdf-lib.
              </p>
              <p className="text-xs" style={{ color: "rgba(18,60,58,0.68)" }}>
                Disclaimer: EyeDoc is an academic prototype only. It is not clinically certified or
                HIPAA/FDA-compliant. Quantitative model accuracy requires evaluation against an
                independent held-out OCT test dataset. Embedded video calling requires operator
                provider configuration.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer
        className="py-8 border-t"
        style={{ backgroundColor: "#123C3A", borderColor: "rgba(243,238,227,0.14)" }}
      >
        <div className="container mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4" style={{ color: "#C47C55" }} />
            <span className="font-bold" style={{ color: "#F3EEE3" }}>
              EyeDoc
            </span>
          </div>
          <p className="text-center" style={{ color: "rgba(243,238,227,0.7)" }}>
            AI-assisted retinal OCT screening support — not a substitute for clinical diagnosis.
          </p>
          <p style={{ color: "rgba(243,238,227,0.6)" }}>© 2026 EyeDoc</p>
        </div>
      </footer>
    </div>
  );
}
