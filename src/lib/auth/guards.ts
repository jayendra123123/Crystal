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
 * Resolves the authenticated Supabase user and their database profile on the server.
 * Deduplicated per server request via React.cache so layouts and pages share one lookup.
 */
export const getAuthenticatedProfile = cache(
  async (): Promise<AuthenticatedContext | null> => {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return null;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single<ProfileRow>();

    if (profileError || !profile) {
      return null;
    }

    return {
      userId: user.id,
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
