import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRow, UserRole } from "@/types/database";

export interface AuthenticatedContext {
  userId: string;
  profile: ProfileRow;
  supabase: Awaited<ReturnType<typeof createClient>>;
}

/**
 * Resolves the authenticated Supabase user (via fast local JWT claims with
 * refresh fallback) and their database profile, deduplicated per server request.
 */
export const getAuthenticatedProfile = cache(
  async (): Promise<AuthenticatedContext | null> => {
    const supabase = await createClient();

    let userId: string | undefined;
    const { data: claimsData } = await supabase.auth.getClaims();
    if (claimsData?.claims?.sub) {
      userId = claimsData.claims.sub;
    } else {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) {
        return null;
      }
      userId = user.id;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, email, role, department, designation, manager_id, created_at")
      .eq("id", userId)
      .single<ProfileRow>();

    if (profileError || !profile) {
      return null;
    }

    return {
      userId,
      profile,
      supabase,
    };
  }
);

/**
 * Server Component guard enforcing authentication and expected role.
 */
export async function requireRole(
  expectedRole: UserRole
): Promise<AuthenticatedContext> {
  const ctx = await getAuthenticatedProfile();
  if (!ctx) {
    redirect("/login");
  }
  if (ctx.profile.role !== expectedRole) {
    redirect(ctx.profile.role === "manager" ? "/manager" : "/employee");
  }
  return ctx;
}
