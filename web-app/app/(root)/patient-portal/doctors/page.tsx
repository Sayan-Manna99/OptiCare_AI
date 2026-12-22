import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { listDoctors } from "@/lib/actions/doctor-directory.actions";
import DoctorDirectoryClient from "./doctor-directory-client";

export const dynamic = "force-dynamic";

export default async function PatientDoctorsPage() {
  await requireRole(["patient"]);
  const initial = await listDoctors({ page: 1, limit: 12 });

  return (
    <div className="space-y-8 pb-16">
      <Link
        href="/patient-portal"
        className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Patient Portal
      </Link>

      <DoctorDirectoryClient
        initialItems={initial.items}
        specializations={initial.specializations}
        initialTotal={initial.total}
        initialPage={initial.page}
        initialTotalPages={initial.totalPages}
        initialError={initial.success ? undefined : initial.message}
      />
    </div>
  );
}
