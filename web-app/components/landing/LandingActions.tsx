"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ScanLine, Brain, LogOut } from "lucide-react";
import { signOut } from "@/lib/actions/auth.actions";
import { useRouter } from "next/navigation";
import { getDashboardPathForRole, getRoleLabel, type UserRole } from "@/lib/auth/roles";

interface LandingActionsProps {
  isAuthenticated: boolean;
  role?: UserRole | null;
  type: "navbar" | "hero";
}

export default function LandingActions({ isAuthenticated, role, type }: LandingActionsProps) {
  const router = useRouter();
  const dashboardPath = role ? getDashboardPathForRole(role) : "/patient-portal";
  const roleLabel = role ? getRoleLabel(role) : "Account";

  const handleSignOut = async () => {
    const result = await signOut();
    if (result.success) {
      router.refresh();
    }
  };

  if (type === "navbar") {
    return (
      <div className="flex items-center gap-3">
        {isAuthenticated ? (
          <div className="flex items-center gap-2">
            <Link
              href={dashboardPath}
              className="text-sm font-bold text-white bg-blue-600 hover:bg-blue-500 px-5 py-2 rounded-xl transition-all shadow-lg shadow-blue-600/25"
            >
              {roleLabel} Portal
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="text-sm font-semibold text-gray-400 hover:text-red-400 transition-colors px-3 py-2 flex items-center gap-1.5"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            <Link
              href="/patient-login"
              className="text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 rounded-xl transition-colors"
              style={{
                color: "#F3EEE3",
                backgroundColor: "rgba(36,107,98,0.28)",
                border: "1px solid rgba(36,107,98,0.7)",
              }}
            >
              Patient Login
            </Link>
            <Link
              href="/doctor-login"
              className="text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 rounded-xl transition-colors"
              style={{
                color: "#F3EEE3",
                backgroundColor: "rgba(196,124,85,0.25)",
                border: "1px solid rgba(196,124,85,0.75)",
              }}
            >
              Doctor Login
            </Link>
            <Link
              href="/sign-up"
              className="hidden sm:inline-flex text-sm font-bold px-4 py-2 rounded-xl transition-opacity hover:opacity-90"
              style={{ backgroundColor: "#246B62", color: "#F3EEE3" }}
            >
              Register
            </Link>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
      {isAuthenticated ? (
        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href={dashboardPath}
            className="inline-flex items-center justify-center gap-2 px-10 py-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-base transition-all shadow-xl shadow-blue-600/25"
          >
            Go to {roleLabel} Dashboard <ArrowRight className="h-5 w-5" />
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-gray-800 hover:bg-gray-700 border border-gray-700 hover:border-red-500/50 text-gray-400 hover:text-red-400 font-bold text-base transition-all"
          >
            <LogOut className="h-5 w-5" /> Sign Out
          </button>
        </div>
      ) : (
        <>
          <a
            href="#roles"
            className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-bold text-base transition-opacity hover:opacity-95 shadow-xl"
            style={{ backgroundColor: "#F3EEE3", color: "#123C3A" }}
          >
            <ScanLine className="h-5 w-5" /> Start Screening
          </a>
          <a
            href="#features"
            className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl border font-bold text-base transition-all hover:bg-white/10"
            style={{
              backgroundColor: "rgba(36,107,98,0.28)",
              borderColor: "rgba(243,238,227,0.22)",
              color: "#F3EEE3",
            }}
          >
            Explore Platform <Brain className="h-5 w-5" />
          </a>
        </>
      )}
    </div>
  );
}
