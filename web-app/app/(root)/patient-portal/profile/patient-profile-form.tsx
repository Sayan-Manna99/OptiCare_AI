"use client";

import React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { ArrowLeft, Save, AlertCircle, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { updateOwnPatientProfile } from "@/lib/actions/profile.actions";
import type { PatientProfileUpdateData } from "@/lib/validations/profile.validation";

interface PatientProfileFormProps {
  initialProfile: {
    userId: string;
    fullName: string;
    email: string;
    role: "patient";
    age: string;
    gender: string;
    phone: string;
    address: string;
    emergencyContact: string;
    medicalNotes: string;
    updatedAt: string | null;
  };
  loadError?: string;
}

export default function PatientProfileForm({
  initialProfile,
  loadError,
}: PatientProfileFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PatientProfileUpdateData>({
    defaultValues: {
      fullName: initialProfile.fullName,
      age: initialProfile.age === "" ? "" : Number(initialProfile.age),
      gender: initialProfile.gender as PatientProfileUpdateData["gender"],
      phone: initialProfile.phone,
      address: initialProfile.address,
      emergencyContact: initialProfile.emergencyContact,
      medicalNotes: initialProfile.medicalNotes,
    },
  });

  const onSubmit = async (data: PatientProfileUpdateData) => {
    const res = await updateOwnPatientProfile(data);
    if (!res.success) {
      toast.error(res.message || "Could not update profile.");
      return;
    }
    toast.success(res.message || "Profile saved.");
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-16">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/patient-portal"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Patient Portal
        </Link>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-400">
          <ShieldCheck className="h-4 w-4" /> Patient Account
        </span>
      </div>

      <div>
        <h1 className="text-3xl font-black text-gray-100 tracking-tight">My Patient Profile</h1>
        <p className="text-sm text-gray-400 mt-1">
          Changes persist to MongoDB. Account role and email are managed by the server.
        </p>
      </div>

      {loadError ? (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 flex items-start gap-3 text-xs text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <p>{loadError}</p>
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="p-8 rounded-3xl bg-gray-900/40 border border-gray-800 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
              Account Email (Read-Only)
            </label>
            <input
              type="email"
              value={initialProfile.email}
              disabled
              className="w-full px-4 py-3 rounded-xl bg-gray-950 border border-gray-800 text-sm text-gray-500 cursor-not-allowed"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
              Role (Read-Only)
            </label>
            <input
              type="text"
              value="Patient"
              disabled
              className="w-full px-4 py-3 rounded-xl bg-gray-950 border border-gray-800 text-sm text-gray-500 cursor-not-allowed"
            />
          </div>

          <div className="sm:col-span-2 space-y-2">
            <label
              htmlFor="fullName"
              className="text-[10px] font-black text-gray-400 uppercase tracking-widest"
            >
              Full Name
            </label>
            <input
              id="fullName"
              type="text"
              {...register("fullName", { required: "Full name is required" })}
              className="w-full px-4 py-3 rounded-xl bg-gray-900/60 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
            />
            {errors.fullName ? (
              <p className="text-xs text-red-400">{errors.fullName.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="age"
              className="text-[10px] font-black text-gray-400 uppercase tracking-widest"
            >
              Age
            </label>
            <input
              id="age"
              type="number"
              min={0}
              max={130}
              {...register("age", {
                setValueAs: (v) => (v === "" ? "" : Number(v)),
              })}
              placeholder="Optional"
              className="w-full px-4 py-3 rounded-xl bg-gray-900/60 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
            />
            {errors.age ? <p className="text-xs text-red-400">{errors.age.message}</p> : null}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="gender"
              className="text-[10px] font-black text-gray-400 uppercase tracking-widest"
            >
              Gender
            </label>
            <select
              id="gender"
              {...register("gender")}
              className="w-full px-4 py-3 rounded-xl bg-gray-900/60 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
            >
              <option value="">Not specified</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="phone"
              className="text-[10px] font-black text-gray-400 uppercase tracking-widest"
            >
              Phone Number
            </label>
            <input
              id="phone"
              type="tel"
              {...register("phone")}
              placeholder="Optional"
              className="w-full px-4 py-3 rounded-xl bg-gray-900/60 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="emergencyContact"
              className="text-[10px] font-black text-gray-400 uppercase tracking-widest"
            >
              Emergency Contact
            </label>
            <input
              id="emergencyContact"
              type="text"
              {...register("emergencyContact")}
              placeholder="Optional"
              className="w-full px-4 py-3 rounded-xl bg-gray-900/60 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="sm:col-span-2 space-y-2">
            <label
              htmlFor="address"
              className="text-[10px] font-black text-gray-400 uppercase tracking-widest"
            >
              Address / City
            </label>
            <input
              id="address"
              type="text"
              {...register("address")}
              placeholder="Optional"
              className="w-full px-4 py-3 rounded-xl bg-gray-900/60 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="sm:col-span-2 space-y-2">
            <label
              htmlFor="medicalNotes"
              className="text-[10px] font-black text-gray-400 uppercase tracking-widest"
            >
              Self-Reported Eye History Notes (Optional)
            </label>
            <textarea
              id="medicalNotes"
              rows={3}
              {...register("medicalNotes")}
              placeholder="Avoid entering sensitive real-world medical data in academic demos..."
              className="w-full px-4 py-3 rounded-xl bg-gray-900/60 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-gray-800 flex items-center justify-between gap-4">
          <p className="text-xs text-gray-500">
            {initialProfile.updatedAt
              ? `Last saved: ${new Date(initialProfile.updatedAt).toLocaleString()}`
              : "Not saved yet"}
          </p>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm transition-all disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {isSubmitting ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}
