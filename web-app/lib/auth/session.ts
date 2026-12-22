import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/better-auth/auth";
import { getDashboardPathForRole, normalizeRole, type UserRole } from "./roles";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  image?: string | null;
}

export interface VerifiedSession {
  user: AuthenticatedUser;
  sessionId: string;
}

/**
 * Cryptographically & DB-verifies the current request's Better Auth session.
 * Returns null for missing, expired, invalid, or forged cookies.
 */
export async function getServerSession(): Promise<VerifiedSession | null> {
  try {
    const auth = await getAuth();
    const result = await auth.api.getSession({
      headers: await headers(),
    });

    if (!result?.user?.id || !result?.session?.id) {
      return null;
    }

    const rawRole = (result.user as { role?: unknown }).role;
    return {
      sessionId: result.session.id,
      user: {
        id: result.user.id,
        name: result.user.name || "EyeDoc User",
        email: result.user.email || "",
        role: normalizeRole(rawRole),
        image: result.user.image ?? null,
      },
    };
  } catch (error) {
    console.error("Server session verification failed:", error);
    return null;
  }
}

/**
 * Requires any valid authenticated session; otherwise redirects to /sign-in.
 */
export async function requireAuth(): Promise<VerifiedSession> {
  const session = await getServerSession();
  if (!session) {
    redirect("/sign-in");
  }
  return session;
}

/**
 * Requires a valid session whose role matches one of `allowedRoles`.
 * Redirects unauthenticated visitors to /sign-in and unauthorized roles to
 * their own role dashboard.
 */
export async function requireRole(allowedRoles: readonly UserRole[]): Promise<VerifiedSession> {
  const session = await requireAuth();
  if (!allowedRoles.includes(session.user.role)) {
    redirect(getDashboardPathForRole(session.user.role));
  }
  return session;
}
