"use client";

import React, { useState } from "react";
import { X, Users, Info } from "lucide-react";
import { toast } from "sonner";

interface RegistrationPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function RegistrationPanel({ isOpen, onClose }: RegistrationPanelProps) {
  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("Male");
  const [email, setEmail] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast.info(
      "Patient registration persistence is not implemented yet. No record was saved (scheduled for Phase 2).",
    );
  };

  return (
    <div className="fixed inset-0 z-[100] overflow-hidden">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="absolute inset-y-0 right-0 w-full max-w-xl bg-gray-950 border-l border-gray-800 shadow-2xl flex flex-col">
        <div className="p-6 border-b border-gray-800 flex items-center justify-between bg-gray-900/40">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-600/10 border border-blue-600/20 flex items-center justify-center text-blue-400">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-100 leading-tight">
                Patient Intake (Preview)
              </h2>
              <p className="text-xs text-gray-500 font-medium">
                Database persistence planned for Phase 2
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close intake preview"
            className="p-2 rounded-lg hover:bg-gray-800 text-gray-500 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/25 flex items-start gap-3">
            <Info className="h-4 w-4 text-yellow-400 shrink-0 mt-0.5" />
            <p className="text-xs text-yellow-200/90 leading-relaxed">
              This form is a UI preview only. Credential generation and MongoDB patient creation are
              disabled until Phase 2.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter full name"
                className="w-full px-4 py-3 rounded-xl bg-gray-900/60 border border-gray-800 text-sm text-gray-200 focus:outline-none focus:border-blue-600/40"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                  Age
                </label>
                <input
                  type="number"
                  min={0}
                  max={130}
                  required
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="45"
                  className="w-full px-4 py-3 rounded-xl bg-gray-900/60 border border-gray-800 text-sm text-gray-200 focus:outline-none focus:border-blue-600/40"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-gray-900/60 border border-gray-800 text-sm text-gray-200 focus:outline-none focus:border-blue-600/40"
                >
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="patient@example.com"
                className="w-full px-4 py-3 rounded-xl bg-gray-900/60 border border-gray-800 text-sm text-gray-200 focus:outline-none focus:border-blue-600/40"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-gray-800 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 rounded-xl text-sm font-bold text-gray-400 hover:text-gray-200"
            >
              Close
            </button>
            <button
              type="submit"
              className="px-8 py-3 rounded-xl bg-gray-800 border border-gray-700 text-gray-300 text-sm font-bold hover:bg-gray-700 transition-colors"
            >
              Not Saved Yet (Phase 2)
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
