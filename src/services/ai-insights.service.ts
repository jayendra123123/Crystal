import type { AuthenticatedContext } from "@/lib/auth/guards";
import { computeReviewInputHash } from "@/lib/groq/hash";
import {
  buildGroqMessages,
  buildSanitizedCoachContext,
} from "@/lib/groq/prompt";
import { generateStructuredCoachInsights } from "@/lib/groq/client";
import { ServiceError } from "@/services/employees.service";
import type { AiInsightRow, PerformanceReviewRow } from "@/types/database";
import type { AiCoachPayload } from "@/types/api";

async function loadOwnedReviewWithPrior(
  ctx: AuthenticatedContext,
  reviewId: string
): Promise<{
  selected: PerformanceReviewRow;
  prior: PerformanceReviewRow[];
}> {
  if (ctx.profile.role !== "employee") {
    throw new ServiceError(
      "FORBIDDEN",
      "AI Performance Coach insights are only available to the reviewed employee.",
      403
    );
  }

  const { data: selected, error: revErr } = await ctx.supabase
    .from("performance_reviews")
    .select("*")
    .eq("id", reviewId)
    .single<PerformanceReviewRow>();

  if (revErr || !selected) {
    throw new ServiceError("NOT_FOUND", "Performance review not found.", 404);
  }

  if (selected.employee_id !== ctx.userId) {
    throw new ServiceError(
      "FORBIDDEN",
      "You can only access AI insights for your own reviews.",
      403
    );
  }

  const { data: priorRows, error: priorErr } = await ctx.supabase
    .from("performance_reviews")
    .select("*")
    .eq("employee_id", ctx.userId)
    .lt("review_month", selected.review_month)
    .order("review_month", { ascending: false })
    .limit(3)
    .returns<PerformanceReviewRow[]>();

  if (priorErr) {
    throw new ServiceError("DB_ERROR", priorErr.message, 500);
  }

  return { selected, prior: priorRows ?? [] };
}

/**
 * Retrieves cached AI insights for a review and flags whether underlying
 * review data has changed since generation (stale cache check).
 */
export async function getAiInsightForReview(
  ctx: AuthenticatedContext,
  reviewId: string
): Promise<AiCoachPayload | null> {
  if (ctx.profile.role !== "employee") {
    throw new ServiceError(
      "FORBIDDEN",
      "AI Performance Coach insights are only available to the reviewed employee.",
      403
    );
  }

  const [reviewRes, cachedRes] = await Promise.all([
    ctx.supabase
      .from("performance_reviews")
      .select("*")
      .eq("id", reviewId)
      .single<PerformanceReviewRow>(),
    ctx.supabase
      .from("ai_insights")
      .select("*")
      .eq("review_id", reviewId)
      .maybeSingle<AiInsightRow>(),
  ]);

  if (reviewRes.error || !reviewRes.data) {
    throw new ServiceError("NOT_FOUND", "Performance review not found.", 404);
  }
  const selected = reviewRes.data;
  if (selected.employee_id !== ctx.userId) {
    throw new ServiceError(
      "FORBIDDEN",
      "You can only access AI insights for your own reviews.",
      403
    );
  }
  if (cachedRes.error) {
    throw new ServiceError("DB_ERROR", cachedRes.error.message, 500);
  }
  if (!cachedRes.data) {
    return null;
  }

  const { data: priorRows, error: priorErr } = await ctx.supabase
    .from("performance_reviews")
    .select("*")
    .eq("employee_id", ctx.userId)
    .lt("review_month", selected.review_month)
    .order("review_month", { ascending: false })
    .limit(3)
    .returns<PerformanceReviewRow[]>();

  if (priorErr) {
    throw new ServiceError("DB_ERROR", priorErr.message, 500);
  }

  const currentHash = computeReviewInputHash(selected, priorRows ?? []);

  return {
    ...cachedRes.data,
    isStale: cachedRes.data.input_hash !== currentHash,
    cached: true,
  };
}

/**
 * Generates or returns cached AI coaching insights for an owned review.
 * Never fabricates fallback content when Groq is unavailable.
 */
export async function generateAiInsightForReview(
  ctx: AuthenticatedContext,
  reviewId: string,
  forceRefresh = false
): Promise<AiCoachPayload> {
  const { selected, prior } = await loadOwnedReviewWithPrior(ctx, reviewId);
  const currentHash = computeReviewInputHash(selected, prior);

  const { data: existing, error: existingErr } = await ctx.supabase
    .from("ai_insights")
    .select("*")
    .eq("review_id", reviewId)
    .maybeSingle<AiInsightRow>();

  if (existingErr) {
    throw new ServiceError("DB_ERROR", existingErr.message, 500);
  }

  if (existing && existing.input_hash === currentHash && !forceRefresh) {
    return {
      ...existing,
      isStale: false,
      cached: true,
    };
  }

  const sanitizedContext = buildSanitizedCoachContext(selected, prior);
  const messages = buildGroqMessages(sanitizedContext);
  const aiResult = await generateStructuredCoachInsights(messages);

  const { data: saved, error: saveErr } = await ctx.supabase
    .from("ai_insights")
    .upsert(
      {
        review_id: reviewId,
        summary: aiResult.summary,
        strengths: aiResult.strengths,
        improvement_areas: aiResult.improvement_areas,
        action_plan: aiResult.action_plan,
        next_month_goal: aiResult.next_month_goal,
        input_hash: currentHash,
        generated_at: new Date().toISOString(),
      },
      { onConflict: "review_id" }
    )
    .select("*")
    .single<AiInsightRow>();

  if (saveErr || !saved) {
    throw new ServiceError(
      "DB_ERROR",
      saveErr?.message ?? "Failed to save AI insights.",
      500
    );
  }

  return {
    ...saved,
    isStale: false,
    cached: false,
  };
}
