"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X, Eye } from "lucide-react";
import Sidebar from "./Sidebar";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/auth/roles";

interface MobileHeaderProps {
  user?: {
    name: string;
    email: string;
    role: UserRole;
  };
}

export default function MobileHeader({ user }: MobileHeaderProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div
      className="lg:hidden flex items-center justify-between p-4 border-b sticky top-0 z-50"
      style={{ backgroundColor: "#123C3A", borderColor: "rgba(243,238,227,0.14)" }}
    >
      <Link href="/" className="flex items-center gap-2">
        <div
          className="h-8 w-8 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: user?.role === "doctor" ? "#C47C55" : "#246B62" }}
        >
          <Eye className="h-5 w-5" style={{ color: "#F3EEE3" }} />
        </div>
        <span className="text-sm font-bold" style={{ color: "#F3EEE3" }}>
          EyeDoc
        </span>
      </Link>

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
        className="p-2 rounded-xl border"
        style={{
          backgroundColor: "rgba(243,238,227,0.08)",
          borderColor: "rgba(243,238,227,0.2)",
          color: "#F3EEE3",
        }}
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          onClick={() => setIsOpen(false)}
        />
      )}

      <div
        className={cn(
          "fixed inset-y-0 left-0 w-64 bg-gray-900 z-50 transform transition-transform duration-300 ease-in-out",
          isOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <Sidebar user={user} />
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label="Close sidebar"
          className="absolute top-6 right-4 p-2 text-gray-500 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
