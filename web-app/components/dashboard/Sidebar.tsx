"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Brain,
  FileText,
  BarChart3,
  Settings,
  MessageSquare,
  ChevronRight,
  Eye,
  ScanLine,
  UserCircle,
  LogOut,
  Stethoscope,
  History,
  Bell,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { signOut } from "@/lib/actions/auth.actions";
import { getRoleLabel, type UserRole } from "@/lib/auth/roles";

const doctorNavItems = [
  { name: "Dashboard", href: "/dashboard", match: "/dashboard", icon: LayoutDashboard },
  { name: "My Patients", href: "/dashboard/patients", match: "/dashboard/patients", icon: Users },
  { name: "Screening Queue", href: "/dashboard/screenings?filter=pending", match: "/dashboard/screenings", icon: Brain },
  { name: "Reviewed Screenings", href: "/dashboard/screenings?filter=reviewed", match: "/dashboard/screenings#reviewed", icon: History },
  { name: "Medical Reports", href: "/dashboard/reports", match: "/dashboard/reports", icon: FileText },
  { name: "Appointments", href: "/dashboard/consultations?view=appointments", match: "/dashboard/consultations#appointments", icon: Stethoscope },
  { name: "Consultations", href: "/dashboard/consultations", match: "/dashboard/consultations", icon: MessageSquare },
  { name: "Analytics", href: "/dashboard/analytics", match: "/dashboard/analytics", icon: BarChart3 },
  { name: "Availability", href: "/dashboard/settings#availability", match: "/dashboard/settings#availability", icon: Settings },
  { name: "Notifications", href: "/notifications", match: "/notifications", icon: Bell },
  { name: "My Profile", href: "/dashboard/settings", match: "/dashboard/settings", icon: UserCircle },
];

const patientNavItems = [
  { name: "Dashboard", href: "/patient-portal", match: "/patient-portal", icon: LayoutDashboard },
  { name: "New Screening", href: "/scan", match: "/scan", icon: ScanLine },
  { name: "Screening History", href: "/patient-portal/scans", match: "/patient-portal/scans", icon: History },
  { name: "Medical Reports", href: "/patient-portal/scans?view=reports", match: "/patient-portal/scans#reports", icon: FileText },
  { name: "Find Doctors", href: "/patient-portal/doctors", match: "/patient-portal/doctors", icon: Stethoscope },
  { name: "Appointments", href: "/patient-portal/consultations?view=appointments", match: "/patient-portal/consultations#appointments", icon: Users },
  { name: "Consultations", href: "/patient-portal/consultations", match: "/patient-portal/consultations", icon: MessageSquare },
  { name: "Notifications", href: "/notifications", match: "/notifications", icon: Bell },
  { name: "My Profile", href: "/patient-portal/profile", match: "/patient-portal/profile", icon: UserCircle },
];

interface SidebarProps {
  user?: {
    name: string;
    email: string;
    role: UserRole;
  };
}

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const role: UserRole = user?.role === "doctor" ? "doctor" : "patient";
  const navItems = role === "doctor" ? doctorNavItems : patientNavItems;
  const displayName = user?.name || "EyeDoc User";
  const displayEmail = user?.email || "";
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "ED";

  const handleSignOut = async () => {
    const res = await signOut();
    if (res.success) {
      router.push("/sign-in");
      router.refresh();
    }
  };

  const roleAccent = role === "doctor" ? "#C47C55" : "#246B62";
  const roleBgSoft = role === "doctor" ? "rgba(196,124,85,0.18)" : "rgba(36,107,98,0.28)";
  const roleBorder = role === "doctor" ? "rgba(196,124,85,0.45)" : "rgba(36,107,98,0.6)";

  return (
    <aside
      className="fixed left-0 top-0 h-screen w-64 backdrop-blur-xl border-r flex flex-col z-40 overflow-hidden group"
      style={{
        backgroundColor: "#123C3A",
        borderColor: "rgba(243,238,227,0.12)",
      }}
    >
      <div className="p-6">
        <Link href="/" className="flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center shadow-lg"
            style={{ backgroundColor: roleAccent }}
          >
            <Eye className="h-6 w-6" style={{ color: "#F3EEE3" }} />
          </div>
          <div className="leading-tight">
            <p className="text-lg font-black" style={{ color: "#F3EEE3" }}>
              EyeDoc
            </p>
            <p
              className="text-[10px] font-bold tracking-widest uppercase"
              style={{ color: "rgba(243,238,227,0.62)" }}
            >
              {getRoleLabel(role)} Workspace
            </p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto scrollbar-hide">
        {navItems.map((item) => {
          const isActive =
            item.match === "/dashboard" || item.match === "/patient-portal"
              ? pathname === item.match
              : !item.match.includes("#") && pathname.startsWith(item.match);
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "group flex items-center justify-between px-3 py-3 rounded-xl transition-all duration-200",
                isActive ? "shadow-sm" : "hover:bg-white/5",
              )}
              style={
                isActive
                  ? {
                      backgroundColor: roleBgSoft,
                      color: "#F3EEE3",
                      border: `1px solid ${roleBorder}`,
                    }
                  : { color: "rgba(243,238,227,0.72)", border: "1px solid transparent" }
              }
            >
              <div className="flex items-center gap-3 min-w-0">
                <item.icon
                  className="h-5 w-5 shrink-0"
                  style={{ color: isActive ? roleAccent : "rgba(243,238,227,0.6)" }}
                />
                <span className="text-sm font-semibold tracking-wide truncate">{item.name}</span>
              </div>
              {isActive && <ChevronRight className="h-4 w-4 opacity-70 shrink-0" />}
            </Link>
          );
        })}
      </nav>

      <div
        className="p-4 mt-auto border-t space-y-2"
        style={{ borderColor: "rgba(243,238,227,0.12)" }}
      >
        <div
          className="flex items-center gap-3 p-2.5 rounded-xl border"
          style={{
            backgroundColor: "rgba(14,38,37,0.55)",
            borderColor: "rgba(243,238,227,0.12)",
          }}
        >
          <div
            className="h-10 w-10 rounded-lg flex items-center justify-center font-bold shrink-0"
            style={{
              backgroundColor: roleBgSoft,
              border: `1px solid ${roleBorder}`,
              color: "#F3EEE3",
            }}
          >
            {initials}
          </div>
          <div className="overflow-hidden min-w-0">
            <p className="text-sm font-bold truncate" style={{ color: "#F3EEE3" }}>
              {displayName}
            </p>
            <p
              className="text-[10px] font-medium truncate"
              style={{ color: "rgba(243,238,227,0.62)" }}
            >
              {displayEmail}
            </p>
            <span
              className="inline-block mt-0.5 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
              style={{
                backgroundColor: roleBgSoft,
                color: "#F3EEE3",
                border: `1px solid ${roleBorder}`,
              }}
            >
              {getRoleLabel(role)}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold hover:bg-red-500/15 transition-colors"
          style={{ color: "rgba(243,238,227,0.72)" }}
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>
    </aside>
  );
}
