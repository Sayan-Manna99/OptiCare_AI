"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { signOut } from "@/lib/actions/auth.actions";
import { toast } from "sonner";

export default function PatientSignOutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleSignOut = async () => {
    setLoading(true);
    try {
      const res = await signOut();
      if (res.success) {
        router.push("/sign-in");
        router.refresh();
      } else {
        toast.error(res.message || "Could not sign out.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      disabled={loading}
      onClick={handleSignOut}
      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-gray-300 hover:text-white hover:bg-white/10 transition-all font-bold text-xs disabled:opacity-50"
    >
      <LogOut className="h-3.5 w-3.5" /> {loading ? "Signing Out..." : "Sign Out"}
    </button>
  );
}
