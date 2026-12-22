import { requireRole } from "@/lib/auth/session";
import { getAuthorizedPatients } from "@/lib/actions/patient-directory.actions";
import PatientsDirectoryClient from "./patients-directory-client";

export const dynamic = "force-dynamic";

export default async function PatientsPage() {
  await requireRole(["doctor"]);
  const initial = await getAuthorizedPatients({ page: 1, limit: 10 });

  return (
    <PatientsDirectoryClient
      initialItems={initial.items}
      initialTotal={initial.total}
      initialPage={initial.page}
      initialTotalPages={initial.totalPages}
      initialError={initial.success ? undefined : initial.message}
    />
  );
}
