import Link from "next/link";
import { ArrowLeft, Building2, Clock, ShieldAlert } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getDoctorPublicProfile } from "@/lib/actions/doctor-directory.actions";
import { listOwnScans } from "@/lib/actions/scan.actions";
import SharingToggle from "./sharing-toggle";
import BookingPanel from "./booking-panel";

export const dynamic = "force-dynamic";

export default async function DoctorProfileDetailPage({
  params,
}: {
  params: Promise<{ doctorId: string }>;
}) {
  await requireRole(["patient"]);
  const { doctorId } = await params;
  const [result, scansRes] = await Promise.all([
    getDoctorPublicProfile(decodeURIComponent(doctorId)),
    listOwnScans({ page: 1, limit: 25 }),
  ]);

  if (!result.success || !result.doctor) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Link
          href="/patient-portal/doctors"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Doctor Directory
        </Link>
        <div className="p-8 rounded-3xl bg-gray-900/40 border border-gray-800 space-y-2">
          <h1 className="text-xl font-bold text-gray-100">Doctor Not Found</h1>
          <p className="text-sm text-gray-400">
            {result.message || "The requested doctor profile does not exist."}
          </p>
        </div>
      </div>
    );
  }

  const doc = result.doctor;

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-16">
      <Link
        href="/patient-portal/doctors"
        className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Doctor Directory
      </Link>

      <div className="p-8 rounded-3xl bg-gray-900/40 border border-gray-800 space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-blue-400">
            {doc.specialization}
          </p>
          <h1 className="text-3xl font-black text-gray-100">{doc.fullName}</h1>
          <div className="inline-flex items-center gap-1.5 text-xs text-yellow-300 bg-yellow-500/10 border border-yellow-500/25 rounded-full px-3 py-1">
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>
              {doc.verificationStatus === "verified"
                ? "Verified Credentials"
                : doc.verificationStatus === "pending"
                  ? "Verification Pending"
                  : "Unverified (Self-Entered Credentials)"}
            </span>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm border-t border-gray-800 pt-6">
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
              Qualifications (Self-Entered)
            </dt>
            <dd className="text-gray-200 mt-1">{doc.qualifications}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
              Experience
            </dt>
            <dd className="text-gray-200 mt-1">{doc.experienceYears} years</dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
              Hospital / Clinic
            </dt>
            <dd className="text-gray-200 mt-1 flex items-center gap-1.5">
              <Building2 className="h-4 w-4 text-gray-500 shrink-0" />
              {doc.hospitalOrClinic}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
              Consultation Availability
            </dt>
            <dd className="text-gray-200 mt-1 flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-gray-500 shrink-0" />
              {doc.consultationAvailability}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
              About
            </dt>
            <dd className="text-gray-300 mt-1 leading-relaxed">
              {doc.bio || "No profile description provided yet."}
            </dd>
          </div>
        </dl>

        <div className="border-t border-gray-800 pt-6 space-y-4">
          <h2 className="text-sm font-bold text-gray-200">Profile Sharing Permission</h2>
          <p className="text-xs text-gray-400 leading-relaxed">
            Control whether this doctor can view your general patient profile in their Authorized
            Patients directory.
          </p>
          <SharingToggle
            doctorUserId={doc.userId}
            initialAuthorized={doc.isAuthorizedByPatient}
          />
        </div>

        <BookingPanel
          doctorId={doc.userId}
          patientScans={(scansRes.items || []).map((s) => ({
            id: s.id,
            fileName: s.fileName,
            predictedClass: s.predictedClass,
            createdAt: s.createdAt,
          }))}
        />
      </div>
    </div>
  );
}
