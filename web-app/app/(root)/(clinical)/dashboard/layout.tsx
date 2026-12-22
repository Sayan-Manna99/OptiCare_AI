import React from "react";
import { requireRole } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function DoctorDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Strict server-side RBAC: Patients attempting to open any /dashboard/* route
  // are redirected to /patient-portal. Unauthenticated users go to /sign-in.
  await requireRole(["doctor"]);
  return <>{children}</>;
}
