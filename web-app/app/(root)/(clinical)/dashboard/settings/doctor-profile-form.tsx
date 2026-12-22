"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { Save, ShieldAlert, LogOut, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { updateOwnDoctorProfile } from "@/lib/actions/profile.actions";
import { signOut } from "@/lib/actions/auth.actions";
import type { DoctorProfileUpdateData } from "@/lib/validations/profile.validation";

interface DoctorProfileFormProps {
  initialProfile: {
    userId: string;
    fullName: string;
    email: string;
    role: "doctor";
    specialization: string;
    qualifications: string;
    experienceYears: number;
    hospitalOrClinic: string;
    consultationAvailability: string;
    bio: string;
    verificationStatus: "unverified" | "pending" | "verified";
    updatedAt: string | null;
  };
  loadError?: string;
}

export default function DoctorProfileForm({ initialProfile, loadError }: DoctorProfileFormProps) {
  const [isSigningOut, setIsSigningOut] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DoctorProfileUpdateData>({
    defaultValues: {
      fullName: initialProfile.fullName,
      specialization: initialProfile.specialization,
      qualifications: initialProfile.qualifications,
      experienceYears: initialProfile.experienceYears,
      hospitalOrClinic: initialProfile.hospitalOrClinic,
      consultationAvailability: initialProfile.consultationAvailability,
      bio: initialProfile.bio,
    },
  });

  const onSubmit = async (data: DoctorProfileUpdateData) => {
    const res = await updateOwnDoctorProfile(data);
    if (!res.success) {
      toast.error(res.message || "Could not update doctor profile.");
      return;
    }
    toast.success(res.message || "Profile saved.");
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      const res = await signOut();
      if (res.success) {
        window.location.href = "/sign-in";
      } else {
        toast.error(res.message || "Could not sign out.");
      }
    } finally {
      setIsSigningOut(false);
    }
  };

  const statusText =
    initialProfile.verificationStatus === "verified"
      ? "Verified"
      : initialProfile.verificationStatus === "pending"
        ? "Pending Review"
        : "Unverified (Self-Entered Credentials)";

  return (
    <div className="max-w-4xl space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-100 tracking-tight">
            Doctor Profile &amp; Account
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Changes persist directly to MongoDB. Role and verification status are server-controlled.
          </p>
        </div>
        <button
          type="button"
          disabled={isSigningOut}
          onClick={handleSignOut}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-bold hover:bg-red-500/15 disabled:opacity-50 w-fit"
        >
          <LogOut className="h-4 w-4" /> {isSigningOut ? "Signing Out..." : "Sign Out"}
        </button>
      </div>

      {loadError ? (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 flex items-start gap-3 text-xs text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <p>{loadError}</p>
        </div>
      ) : null}

      <div className="p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/25 flex items-start gap-3 text-xs text-yellow-200/90">
        <ShieldAlert className="h-4 w-4 text-yellow-400 shrink-0 mt-0.5" />
        <p>
          Role: <strong>Doctor</strong> · Verification Status: <strong>{statusText}</strong>.
          Self-entered qualifications are not independently verified and cannot be changed to
          &ldquo;verified&rdquo; from this form.
        </p>
      </div>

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
              Account Role (Read-Only)
            </label>
            <input
              type="text"
              value="Doctor"
              disabled
              className="w-full px-4 py-3 rounded-xl bg-gray-950 border border-gray-800 text-sm text-gray-500 cursor-not-allowed"
            />
          </div>

          <div className="space-y-2">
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
              htmlFor="specialization"
              className="text-[10px] font-black text-gray-400 uppercase tracking-widest"
            >
              Specialization
            </label>
            <input
              id="specialization"
              type="text"
              {...register("specialization", { required: "Specialization is required" })}
              placeholder="e.g. Vitreoretinal Ophthalmology"
              className="w-full px-4 py-3 rounded-xl bg-gray-900/60 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
            />
            {errors.specialization ? (
              <p className="text-xs text-red-400">{errors.specialization.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="qualifications"
              className="text-[10px] font-black text-gray-400 uppercase tracking-widest"
            >
              Qualifications (Self-Entered)
            </label>
            <input
              id="qualifications"
              type="text"
              {...register("qualifications", { required: "Qualifications are required" })}
              placeholder="e.g. MBBS, MS Ophthalmology"
              className="w-full px-4 py-3 rounded-xl bg-gray-900/60 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
            />
            {errors.qualifications ? (
              <p className="text-xs text-red-400">{errors.qualifications.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="experienceYears"
              className="text-[10px] font-black text-gray-400 uppercase tracking-widest"
            >
              Experience (Years)
            </label>
            <input
              id="experienceYears"
              type="number"
              min={0}
              max={80}
              {...register("experienceYears", { valueAsNumber: true })}
              className="w-full px-4 py-3 rounded-xl bg-gray-900/60 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
            />
            {errors.experienceYears ? (
              <p className="text-xs text-red-400">{errors.experienceYears.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="hospitalOrClinic"
              className="text-[10px] font-black text-gray-400 uppercase tracking-widest"
            >
              Hospital / Clinic Name
            </label>
            <input
              id="hospitalOrClinic"
              type="text"
              {...register("hospitalOrClinic", { required: "Hospital or clinic is required" })}
              className="w-full px-4 py-3 rounded-xl bg-gray-900/60 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
            />
            {errors.hospitalOrClinic ? (
              <p className="text-xs text-red-400">{errors.hospitalOrClinic.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="consultationAvailability"
              className="text-[10px] font-black text-gray-400 uppercase tracking-widest"
            >
              Consultation Availability
            </label>
            <input
              id="consultationAvailability"
              type="text"
              {...register("consultationAvailability", {
                required: "Availability schedule is required",
              })}
              placeholder="e.g. Mon-Fri, 10:00 AM - 4:00 PM"
              className="w-full px-4 py-3 rounded-xl bg-gray-900/60 border border-gray-700 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
            />
            {errors.consultationAvailability ? (
              <p className="text-xs text-red-400">{errors.consultationAvailability.message}</p>
            ) : null}
          </div>

          <div className="sm:col-span-2 space-y-2">
            <label
              htmlFor="bio"
              className="text-[10px] font-black text-gray-400 uppercase tracking-widest"
            >
              Profile Description
            </label>
            <textarea
              id="bio"
              rows={4}
              {...register("bio")}
              placeholder="Brief overview of your practice..."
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
            {isSubmitting ? "Saving..." : "Save Doctor Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}
