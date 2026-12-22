import Link from "next/link";
import { ArrowLeft, ShieldAlert, ShieldCheck, Brain, CalendarClock } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { getAuthorizedPatientDetail } from "@/lib/actions/patient-directory.actions";

export const dynamic = "force-dynamic";

export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ patientId: string }>;
}) {
  await requireRole(["doctor"]);
  const { patientId } = await params;
  const result = await getAuthorizedPatientDetail(decodeURIComponent(patientId));

  if (!result.success || !result.patient) {
    return (
      <div className="max-w-3xl space-y-6">
        <Link
          href="/dashboard/patients"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Authorized Patients
        </Link>
        <div className="p-8 rounded-3xl bg-red-500/5 border border-red-500/25 space-y-3">
          <div className="flex items-center gap-2.5 text-red-400">
            <ShieldAlert className="h-5 w-5" />
            <h1 className="text-xl font-bold">
              {result.forbidden ? "Access Denied" : "Record Unavailable"}
            </h1>
          </div>
          <p className="text-sm text-gray-400">
            {result.message || "You do not have permission to view this patient record."}
          </p>
        </div>
      </div>
    );
  }

  const p = result.patient;

  return (
    <div className="max-w-4xl space-y-8">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/dashboard/patients"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Authorized Patients
        </Link>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/25 text-teal-400 text-xs font-bold">
          <ShieldCheck className="h-3.5 w-3.5" /> Authorized Since{" "}
          {new Date(p.authorizedAt).toLocaleDateString()}
        </span>
      </div>

      <div>
        <h1 className="text-3xl font-black text-gray-100">{p.fullName}</h1>
        <p className="text-xs font-mono text-gray-500 mt-1">Patient User ID: {p.userId}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-gray-900/40 border border-gray-800 flex items-center gap-4">
          <Brain className="h-6 w-6 text-blue-400" />
          <div>
            <p className="text-2xl font-black text-gray-100">{p.scanCount}</p>
            <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">
              Saved OCT Scans
            </p>
          </div>
        </div>
        <div className="p-5 rounded-2xl bg-gray-900/40 border border-gray-800 flex items-center gap-4">
          <CalendarClock className="h-6 w-6 text-purple-400" />
          <div>
            <p className="text-2xl font-black text-gray-100">{p.appointmentCount}</p>
            <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">
              Appointments With You
            </p>
          </div>
        </div>
      </div>

      <div className="p-8 rounded-3xl bg-gray-900/40 border border-gray-800 space-y-6">
        <h2 className="text-lg font-bold text-gray-100">Shared Patient Profile</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Age</dt>
            <dd className="text-gray-200 mt-1">{p.age !== null ? `${p.age} years` : "Not provided"}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Gender</dt>
            <dd className="text-gray-200 mt-1">{p.gender || "Not provided"}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Phone</dt>
            <dd className="text-gray-200 mt-1">{p.phone || "Not provided"}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
              Emergency Contact
            </dt>
            <dd className="text-gray-200 mt-1">{p.emergencyContact || "Not provided"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
              Address
            </dt>
            <dd className="text-gray-200 mt-1">{p.address || "Not provided"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
              Self-Reported Eye History Notes
            </dt>
            <dd className="text-gray-300 mt-1 leading-relaxed">
              {p.medicalNotes || "No notes provided."}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
