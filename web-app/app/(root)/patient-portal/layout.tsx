import React from "react";
import Sidebar from "@/components/dashboard/Sidebar";
import MobileHeader from "@/components/dashboard/MobileHeader";
import { requireRole } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function PatientPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Strict server-side RBAC: Doctors are redirected to /dashboard;
  // unauthenticated visitors are redirected to /sign-in.
  const session = await requireRole(["patient"]);
  const user = {
    name: session.user.name,
    email: session.user.email,
    role: session.user.role,
  };

  return (
    <div
      className="flex flex-col lg:flex-row min-h-screen text-gray-300"
      style={{
        background: "radial-gradient(circle at top left, #123C3A 0%, #0C2120 42%, #0A1514 100%)",
      }}
    >
      <MobileHeader user={user} />
      <div className="hidden lg:block w-64 shrink-0">
        <Sidebar user={user} />
      </div>
      <div className="flex-1 min-w-0 p-4 md:p-8 lg:p-10">
        <div className="max-w-6xl mx-auto">{children}</div>
      </div>
    </div>
  );
}
