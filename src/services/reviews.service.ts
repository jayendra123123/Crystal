import type { AuthenticatedContext } from "@/lib/auth/guards";
import { normalizeReviewMonth } from "@/lib/utils/dates";
import type {
  CreateReviewInput,
  UpdateReviewInput,
} from "@/lib/validations/review";
import { mapReviewToDTO, ServiceError } from "@/services/employees.service";
import type { PerformanceReviewRow, ProfileRow } from "@/types/database";
import type { ReviewDTO } from "@/types/api";

export interface ListReviewsFilters {
  month?: string;
  employeeId?: string;
}

/**
 * Lists reviews scoped strictly to the authenticated user's authorization.
 */
export async function listReviews(
  ctx: AuthenticatedContext,
  filters: ListReviewsFilters
): Promise<ReviewDTO[]> {
  let query = ctx.supabase
    .from("performance_reviews")
    .select("*")
    .order("review_month", { ascending: false });

  if (ctx.profile.role === "employee") {
    if (filters.employeeId && filters.employeeId !== ctx.userId) {
      throw new ServiceError(
        "FORBIDDEN",
        "You can only view your own performance reviews.",
        403
      );
    }
    query = query.eq("employee_id", ctx.userId);
  } else {
    query = query.eq("manager_id", ctx.userId);
    if (filters.employeeId) {
      query = query.eq("employee_id", filters.employeeId);
    }
  }

  if (filters.month) {
    query = query.eq("review_month", normalizeReviewMonth(filters.month));
  }

  const { data, error } = await query.returns<PerformanceReviewRow[]>();
  if (error) {
    throw new ServiceError("DB_ERROR", error.message, 500);
  }

  return (data ?? []).map(mapReviewToDTO);
}

/**
 * Fetches a single review with strict role & assignment authorization.
 */
export async function getReviewById(
  ctx: AuthenticatedContext,
  reviewId: string
): Promise<ReviewDTO> {
  const { data: review, error } = await ctx.supabase
    .from("performance_reviews")
    .select("*")
    .eq("id", reviewId)
    .single<PerformanceReviewRow>();

  if (error || !review) {
    throw new ServiceError("NOT_FOUND", "Performance review not found.", 404);
  }

  if (ctx.profile.role === "employee") {
    if (review.employee_id !== ctx.userId) {
      throw new ServiceError(
        "FORBIDDEN",
        "You are not authorized to view this review.",
        403
      );
    }
  } else if (review.manager_id !== ctx.userId) {
    throw new ServiceError(
      "FORBIDDEN",
      "You are not authorized to view this review.",
      403
    );
  }

  return mapReviewToDTO(review);
}

/**
 * Creates a monthly performance review on behalf of the authenticated manager.
 * Rejects unassigned employees (403) and duplicate monthly reviews (409).
 */
export async function createReview(
  ctx: AuthenticatedContext,
  input: CreateReviewInput
): Promise<ReviewDTO> {
  if (ctx.profile.role !== "manager") {
    throw new ServiceError(
      "FORBIDDEN",
      "Only managers can submit performance reviews.",
      403
    );
  }

  const { data: employee, error: empErr } = await ctx.supabase
    .from("profiles")
    .select("id, role, manager_id")
    .eq("id", input.employee_id)
    .single<Pick<ProfileRow, "id" | "role" | "manager_id">>();

  if (empErr || !employee) {
    throw new ServiceError("NOT_FOUND", "Target employee not found.", 404);
  }

  if (employee.role !== "employee" || employee.manager_id !== ctx.userId) {
    throw new ServiceError(
      "FORBIDDEN",
      "You can only review employees directly assigned to you.",
      403
    );
  }

  const { data: created, error: insertErr } = await ctx.supabase
    .from("performance_reviews")
    .insert({
      employee_id: input.employee_id,
      manager_id: ctx.userId,
      review_month: input.review_month,
      output_quality: input.output_quality,
      attendance: input.attendance,
      teamwork: input.teamwork,
      comment: input.comment.trim(),
    })
    .select("*")
    .single<PerformanceReviewRow>();

  if (insertErr) {
    if (insertErr.code === "23505") {
      throw new ServiceError(
        "DUPLICATE_REVIEW",
        "A review for this employee and month already exists. Please edit the existing review instead.",
        409
      );
    }
    throw new ServiceError("DB_ERROR", insertErr.message, 500);
  }

  return mapReviewToDTO(created);
}

/**
 * Updates an existing monthly performance review owned by the authenticated manager.
 */
export async function updateReview(
  ctx: AuthenticatedContext,
  reviewId: string,
  input: UpdateReviewInput
): Promise<ReviewDTO> {
  if (ctx.profile.role !== "manager") {
    throw new ServiceError(
      "FORBIDDEN",
      "Only managers can edit performance reviews.",
      403
    );
  }

  const { data: existing, error: fetchErr } = await ctx.supabase
    .from("performance_reviews")
    .select("*")
    .eq("id", reviewId)
    .single<PerformanceReviewRow>();

  if (fetchErr || !existing) {
    throw new ServiceError("NOT_FOUND", "Performance review not found.", 404);
  }

  if (existing.manager_id !== ctx.userId) {
    throw new ServiceError(
      "FORBIDDEN",
      "You can only edit reviews for employees assigned to you.",
      403
    );
  }

  const updatePayload: Partial<PerformanceReviewRow> = {};
  if (input.output_quality !== undefined) {
    updatePayload.output_quality = input.output_quality;
  }
  if (input.attendance !== undefined) {
    updatePayload.attendance = input.attendance;
  }
  if (input.teamwork !== undefined) {
    updatePayload.teamwork = input.teamwork;
  }
  if (input.comment !== undefined) {
    updatePayload.comment = input.comment.trim();
  }

  const { data: updated, error: updateErr } = await ctx.supabase
    .from("performance_reviews")
    .update(updatePayload)
    .eq("id", reviewId)
    .eq("manager_id", ctx.userId)
    .select("*")
    .single<PerformanceReviewRow>();

  if (updateErr || !updated) {
    throw new ServiceError(
      "DB_ERROR",
      updateErr?.message ?? "Failed to update performance review.",
      500
    );
  }

  return mapReviewToDTO(updated);
}
