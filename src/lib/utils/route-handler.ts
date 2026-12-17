import { ZodError } from "zod";
import { getAuthenticatedProfile } from "@/lib/auth/guards";
import { apiError } from "@/lib/utils/api-response";
import { ServiceError } from "@/services/employees.service";

export async function requireApiAuth() {
  const ctx = await getAuthenticatedProfile();
  if (!ctx) {
    return {
      ctx: null,
      response: apiError("UNAUTHORIZED", "Authentication required.", 401),
    };
  }
  return { ctx, response: null };
}

export function handleRouteError(err: unknown) {
  if (err instanceof ServiceError) {
    return apiError(err.code, err.message, err.status);
  }
  if (err instanceof ZodError) {
    return apiError(
      "VALIDATION_ERROR",
      "Invalid request input.",
      400,
      err.flatten()
    );
  }
  const message =
    err instanceof Error ? err.message : "An unexpected error occurred.";
  return apiError("INTERNAL_ERROR", message, 500);
}
