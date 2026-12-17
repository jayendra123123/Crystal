import type { AuthenticatedContext } from "@/lib/auth/guards";
import { getCurrentYearMonth, normalizeReviewMonth } from "@/lib/utils/dates";
import { calculateOverallAverage } from "@/lib/utils/metrics";
import type { PerformanceReviewRow, ProfileRow } from "@/types/database";
import type { EmployeeDirectoryItem, ReviewDTO } from "@/types/api";

export class ServiceError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number
  ) {
    super(message);
  }
}

export function mapReviewToDTO(row: PerformanceReviewRow): ReviewDTO {
  return {
    ...row,
    overall_average: calculateOverallAverage({
      output_quality: row.output_quality,
      attendance: row.attendance,
      teamwork: row.teamwork,
    }),
  };
}

export interface ListAssignedEmployeesFilters {
  month?: string;
  search?: string;
  department?: string;
  status?: "all" | "completed" | "pending";
}

/**
 * Lists all employees assigned to the authenticated manager, enriched with their
 * review status and review record for the selected month.
 */
export async function listAssignedEmployees(
  ctx: AuthenticatedContext,
  filters: ListAssignedEmployeesFilters
): Promise<EmployeeDirectoryItem[]> {
  if (ctx.profile.role !== "manager") {
    throw new ServiceError("FORBIDDEN", "Manager access required.", 403);
  }

  const targetMonth = normalizeReviewMonth(
    filters.month ?? getCurrentYearMonth()
  );

  const [
    { data: employees, error: empErr },
    { data: reviews, error: revErr },
  ] = await Promise.all([
    ctx.supabase
      .from("profiles")
      .select("*")
      .eq("manager_id", ctx.userId)
      .eq("role", "employee")
      .order("full_name", { ascending: true })
      .returns<ProfileRow[]>(),
    ctx.supabase
      .from("performance_reviews")
      .select("*")
      .eq("manager_id", ctx.userId)
      .eq("review_month", targetMonth)
      .returns<PerformanceReviewRow[]>(),
  ]);

  if (empErr) {
    throw new ServiceError("DB_ERROR", empErr.message, 500);
  }
  if (revErr) {
    throw new ServiceError("DB_ERROR", revErr.message, 500);
  }

  const reviewByEmployee = new Map<string, ReviewDTO>();
  for (const r of reviews ?? []) {
    reviewByEmployee.set(r.employee_id, mapReviewToDTO(r));
  }

  const searchLower = filters.search?.toLowerCase() ?? "";
  const departmentFilter = filters.department?.trim() ?? "";
  const statusFilter = filters.status ?? "all";

  return (employees ?? [])
    .map<EmployeeDirectoryItem>((emp) => {
      const review = reviewByEmployee.get(emp.id) ?? null;
      return {
        ...emp,
        review_status: review ? "completed" : "pending",
        review,
      };
    })
    .filter((item) => {
      if (
        searchLower &&
        !item.full_name.toLowerCase().includes(searchLower) &&
        !item.designation.toLowerCase().includes(searchLower)
      ) {
        return false;
      }
      if (
        departmentFilter &&
        departmentFilter !== "all" &&
        item.department !== departmentFilter
      ) {
        return false;
      }
      if (statusFilter !== "all" && item.review_status !== statusFilter) {
        return false;
      }
      return true;
    });
}

/**
 * Fetches an employee profile and all their reviews if authorized
 * (either the employee themselves or their assigned manager).
 */
export async function getEmployeeDetail(
  ctx: AuthenticatedContext,
  employeeId: string
): Promise<{ profile: ProfileRow; reviews: ReviewDTO[] }> {
  if (ctx.profile.role === "employee" && ctx.userId !== employeeId) {
    throw new ServiceError(
      "FORBIDDEN",
      "You are not authorized to access another employee's record.",
      403
    );
  }

  const [
    { data: profile, error: profErr },
    { data: reviews, error: revErr },
  ] = await Promise.all([
    ctx.supabase
      .from("profiles")
      .select("*")
      .eq("id", employeeId)
      .single<ProfileRow>(),
    ctx.supabase
      .from("performance_reviews")
      .select("*")
      .eq("employee_id", employeeId)
      .order("review_month", { ascending: false })
      .returns<PerformanceReviewRow[]>(),
  ]);

  if (profErr || !profile) {
    throw new ServiceError("NOT_FOUND", "Employee not found.", 404);
  }

  if (ctx.profile.role === "manager" && profile.manager_id !== ctx.userId) {
    throw new ServiceError(
      "FORBIDDEN",
      "You are not assigned as the manager for this employee.",
      403
    );
  }

  if (revErr) {
    throw new ServiceError("DB_ERROR", revErr.message, 500);
  }

  return {
    profile,
    reviews: (reviews ?? []).map(mapReviewToDTO),
  };
}
