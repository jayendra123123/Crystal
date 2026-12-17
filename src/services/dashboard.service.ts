import type { AuthenticatedContext } from "@/lib/auth/guards";
import {
  formatMonthLabel,
  getCurrentYearMonth,
  toYearMonth,
} from "@/lib/utils/dates";
import { calculateScoreDeltas } from "@/lib/utils/metrics";
import { computeReviewInputHash } from "@/lib/groq/hash";
import {
  listAssignedEmployees,
  mapReviewToDTO,
  ServiceError,
} from "@/services/employees.service";
import type { AiInsightRow, PerformanceReviewRow } from "@/types/database";
import type {
  AiCoachPayload,
  EmployeeDashboardData,
  ManagerDashboardData,
} from "@/types/api";

/**
 * Computes manager dashboard statistics and employee review table from live database rows.
 */
export async function getManagerDashboard(
  ctx: AuthenticatedContext,
  month?: string
): Promise<ManagerDashboardData> {
  if (ctx.profile.role !== "manager") {
    throw new ServiceError("FORBIDDEN", "Manager access required.", 403);
  }

  const selectedMonth = month ?? getCurrentYearMonth();
  const allEmployees = await listAssignedEmployees(ctx, {
    month: selectedMonth,
    status: "all",
  });

  const totalEmployees = allEmployees.length;
  const completedReviews = allEmployees.filter(
    (emp) => emp.review_status === "completed"
  ).length;
  const pendingReviews = totalEmployees - completedReviews;
  const completionPercentage =
    totalEmployees > 0
      ? Math.round((completedReviews / totalEmployees) * 100)
      : 0;

  const departments = Array.from(
    new Set(allEmployees.map((emp) => emp.department))
  ).sort((a, b) => a.localeCompare(b));

  return {
    month: selectedMonth,
    totalEmployees,
    completedReviews,
    pendingReviews,
    completionPercentage,
    departments,
    employees: allEmployees,
  };
}

/**
 * Computes personalized employee dashboard data: latest scores, MoM deltas,
 * interactive chart series (oldest-to-newest), and review timeline (newest-first).
 */
export async function getEmployeeDashboard(
  ctx: AuthenticatedContext
): Promise<EmployeeDashboardData> {
  if (ctx.profile.role !== "employee") {
    throw new ServiceError("FORBIDDEN", "Employee access required.", 403);
  }

  const { data: reviewRows, error } = await ctx.supabase
    .from("performance_reviews")
    .select("*")
    .eq("employee_id", ctx.userId)
    .order("review_month", { ascending: false })
    .returns<PerformanceReviewRow[]>();

  if (error) {
    throw new ServiceError("DB_ERROR", error.message, 500);
  }

  const timeline = (reviewRows ?? []).map(mapReviewToDTO);
  const latestReview = timeline[0] ?? null;
  const previousReview = timeline[1] ?? null;

  const deltas = calculateScoreDeltas(latestReview, previousReview);

  const chartSeries = [...timeline]
    .reverse()
    .map((item) => ({
      month: toYearMonth(item.review_month),
      label: formatMonthLabel(item.review_month, true),
      output_quality: item.output_quality,
      attendance: item.attendance,
      teamwork: item.teamwork,
      overall: item.overall_average,
    }));

  return {
    profile: ctx.profile,
    latestReview,
    previousReview,
    deltas,
    chartSeries,
    timeline,
  };
}

/**
 * Batch-loads all cached AI insights for the employee's timeline in one query
 * and evaluates staleness against up to 3 prior reviews per reviewed month.
 */
export async function getEmployeeInsightsMap(
  ctx: AuthenticatedContext,
  timelineRows: PerformanceReviewRow[]
): Promise<Record<string, AiCoachPayload>> {
  if (timelineRows.length === 0) {
    return {};
  }

  const reviewIds = timelineRows.map((r) => r.id);
  const { data: insightRows, error } = await ctx.supabase
    .from("ai_insights")
    .select(
      "id, review_id, summary, strengths, improvement_areas, action_plan, next_month_goal, input_hash, generated_at"
    )
    .in("review_id", reviewIds)
    .returns<AiInsightRow[]>();

  if (error || !insightRows) {
    return {};
  }

  const result: Record<string, AiCoachPayload> = {};
  for (const insight of insightRows) {
    const idx = timelineRows.findIndex((r) => r.id === insight.review_id);
    if (idx === -1) continue;
    const selected = timelineRows[idx];
    const prior = timelineRows.slice(idx + 1, idx + 4);
    const liveHash = computeReviewInputHash(selected, prior);
    result[insight.review_id] = {
      ...insight,
      isStale: insight.input_hash !== liveHash,
      cached: true,
    };
  }

  return result;
}
