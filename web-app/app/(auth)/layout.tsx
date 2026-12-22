import Link from "next/link";
import { Eye } from "lucide-react";

const Layout = async ({ children }: { children: React.ReactNode }) => {
  return (
    <main
      className="eyedoc-auth-shell min-h-screen flex flex-col"
      style={{ backgroundColor: "#F3EEE3", color: "#123C3A" }}
    >
      {/* Top Bar with Explicit Role Entry Navigation */}
      <header
        className="w-full border-b px-4 sm:px-8 py-4"
        style={{ backgroundColor: "#123C3A", borderColor: "rgba(243,238,227,0.14)" }}
      >
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3">
            <div
              className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: "#246B62" }}
            >
              <Eye className="h-5 w-5" style={{ color: "#F3EEE3" }} />
            </div>
            <div>
              <p className="text-base font-bold leading-tight" style={{ color: "#F3EEE3" }}>
                EyeDoc
              </p>
              <p className="text-[11px] font-medium" style={{ color: "rgba(243,238,227,0.7)" }}>
                Retinal Disease Detection &amp; Consultation
              </p>
            </div>
          </Link>

          <nav className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <Link
              href="/patient-login"
              className="px-3.5 py-2 rounded-lg transition-colors"
              style={{
                backgroundColor: "rgba(36,107,98,0.35)",
                color: "#F3EEE3",
                border: "1px solid rgba(36,107,98,0.8)",
              }}
            >
              Patient Login
            </Link>
            <Link
              href="/doctor-login"
              className="px-3.5 py-2 rounded-lg transition-colors"
              style={{
                backgroundColor: "rgba(196,124,85,0.22)",
                color: "#F3EEE3",
                border: "1px solid rgba(196,124,85,0.75)",
              }}
            >
              Doctor Login
            </Link>
          </nav>
        </div>
      </header>

      {/* Centered Auth Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-10">
        <div className="w-full max-w-lg">{children}</div>
      </div>

      {/* Subtle Academic Disclaimer Footer */}
      <footer
        className="w-full px-4 py-4 text-center text-[11px]"
        style={{ color: "rgba(18,60,58,0.68)" }}
      >
        EyeDoc Academic Prototype — AI predictions are for screening support only, not a clinically
        confirmed diagnosis.
      </footer>
    </main>
  );
};

export default Layout;
