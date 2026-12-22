import { requireRole } from "@/lib/auth/session";
import { getOwnPatientProfile } from "@/lib/actions/profile.actions";
import PatientProfileForm from "./patient-profile-form";

export const dynamic = "force-dynamic";

export default async function PatientProfilePage() {
  const session = await requireRole(["patient"]);
  const result = await getOwnPatientProfile();

  const initialProfile = result.profile || {
    userId: session.user.id,
    fullName: session.user.name,
    email: session.user.email,
    role: "patient" as const,
    age: "",
    gender: "",
    phone: "",
    address: "",
    emergencyContact: "",
    medicalNotes: "",
    updatedAt: null,
  };

  return (
    <PatientProfileForm
      initialProfile={initialProfile}
      loadError={result.success ? undefined : result.message}
    />
  );
}
