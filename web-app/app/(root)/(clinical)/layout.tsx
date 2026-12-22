import React from "react";
import Sidebar from "@/components/dashboard/Sidebar";
import MobileHeader from "@/components/dashboard/MobileHeader";
import { requireAuth } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function ClinicalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Both authenticated patients and doctors can access /scan and /result.
  // Clinician-only /dashboard/* routes enforce role === "doctor" inside dashboard/layout.tsx.
  const session = await requireAuth();
  const user = {
    name: session.user.name,
    email: session.user.email,
    role: session.user.role,
  };

  return (
    <div
      className="flex flex-col lg:flex-row min-h-screen"
      style={{
        background: "radial-gradient(circle at top right, #123C3A 0%, #0C2120 45%, #0A1514 100%)",
      }}
    >
      <MobileHeader user={user} />
      <div className="hidden lg:block w-64 shrink-0">
        <Sidebar user={user} />
      </div>
      <div className="flex-1 min-w-0 p-4 md:p-8 lg:p-10">{children}</div>
    </div>
  );
}
