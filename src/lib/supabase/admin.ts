import { createClient } from "@supabase/supabase-js";

/**
 * Administrative Supabase client using the service-role key.
 * Strictly for protected CLI/seed scripts; never expose or import in client code.
 */
export function createAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("Admin client must never run in the browser.");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY for admin operations."
    );
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
