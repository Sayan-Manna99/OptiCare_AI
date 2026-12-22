export type UserRole = "patient" | "doctor";

export const VALID_ROLES: readonly UserRole[] = ["patient", "doctor"] as const;

export function normalizeRole(value: unknown): UserRole {
  return value === "doctor" ? "doctor" : "patient";
}

export function getDashboardPathForRole(role: UserRole): string {
  return role === "doctor" ? "/dashboard" : "/patient-portal";
}

export function getProfilePathForRole(role: UserRole): string {
  return role === "doctor" ? "/dashboard/settings" : "/patient-portal/profile";
}

export function getRoleLabel(role: UserRole): string {
  return role === "doctor" ? "Doctor" : "Patient";
}
