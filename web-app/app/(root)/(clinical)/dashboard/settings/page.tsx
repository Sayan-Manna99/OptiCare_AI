import { requireRole } from "@/lib/auth/session";
import { getOwnDoctorProfile } from "@/lib/actions/profile.actions";
import { connectToDB } from "@/lib/db/mongoose";
import { DoctorProfile } from "@/lib/models";
import { DEFAULT_SCHEDULE } from "@/lib/consultations/slots";
import DoctorProfileForm from "./doctor-profile-form";
import AvailabilityForm from "./availability-form";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await requireRole(["doctor"]);
  const result = await getOwnDoctorProfile();

  await connectToDB();
  const docRecord = await DoctorProfile.findOne({ userId: session.user.id }).lean();
  const schedule = docRecord?.availabilitySchedule?.days?.length
    ? {
        days: [...docRecord.availabilitySchedule.days],
        startTime: docRecord.availabilitySchedule.startTime,
        endTime: docRecord.availabilitySchedule.endTime,
        slotDurationMinutes: docRecord.availabilitySchedule.slotDurationMinutes,
        timezone: docRecord.availabilitySchedule.timezone,
      }
    : DEFAULT_SCHEDULE;

  const initialProfile = result.profile || {
    userId: session.user.id,
    fullName: session.user.name,
    email: session.user.email,
    role: "doctor" as const,
    specialization: "",
    qualifications: "",
    experienceYears: 0,
    hospitalOrClinic: "",
    consultationAvailability: "",
    bio: "",
    verificationStatus: "unverified" as const,
    updatedAt: null,
  };

  return (
    <div className="space-y-4 pb-16">
      <DoctorProfileForm
        initialProfile={initialProfile}
        loadError={result.success ? undefined : result.message}
      />
      <div id="availability" className="scroll-mt-8">
        <AvailabilityForm initialSchedule={schedule} />
      </div>
    </div>
  );
}
