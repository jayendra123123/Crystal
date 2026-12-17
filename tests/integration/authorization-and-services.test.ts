import { describe, expect, it, vi } from "vitest";
import type { AuthenticatedContext } from "@/lib/auth/guards";
import { createReview, getReviewById } from "@/services/reviews.service";
import {
  getEmployeeDetail,
  listAssignedEmployees,
} from "@/services/employees.service";
import {
  getEmployeeDashboard,
  getManagerDashboard,
} from "@/services/dashboard.service";
import {
  generateAiInsightForReview,
  getAiInsightForReview,
} from "@/services/ai-insights.service";
import { computeReviewInputHash } from "@/lib/groq/hash";
import type { PerformanceReviewRow, ProfileRow } from "@/types/database";

const MANAGER_ID = "00000000-0000-4000-8000-000000000001";
const EMPLOYEE_ID = "00000000-0000-4000-8000-000000000002";
const OTHER_EMPLOYEE_ID = "00000000-0000-4000-8000-000000000003";
const OTHER_MANAGER_ID = "00000000-0000-4000-8000-000000000004";

const managerProfile: ProfileRow = {
  id: MANAGER_ID,
  full_name: "Ananya Sharma",
  email: "ananya@crystalpeople.demo",
  role: "manager",
  department: "Operations",
  designation: "Operations Manager",
  manager_id: null,
  created_at: "2026-01-01T00:00:00Z",
};

const employeeProfile: ProfileRow = {
  id: EMPLOYEE_ID,
  full_name: "Aarav Patel",
  email: "aarav@crystalpeople.demo",
  role: "employee",
  department: "Engineering",
  designation: "Telemetry Engineer",
  manager_id: MANAGER_ID,
  created_at: "2026-01-01T00:00:00Z",
};

function makeCtx(
  profile: ProfileRow,
  supabaseMock: unknown
): AuthenticatedContext {
  return {
    userId: profile.id,
    profile,
    supabase: supabaseMock as AuthenticatedContext["supabase"],
  };
}

describe("Authorization & service isolation", () => {
  it("blocks employees from manager-only endpoints and services (403)", async () => {
    const empCtx = makeCtx(employeeProfile, {});

    await expect(
      listAssignedEmployees(empCtx, {})
    ).rejects.toMatchObject({ status: 403 });

    await expect(getManagerDashboard(empCtx)).rejects.toMatchObject({
      status: 403,
    });

    await expect(
      createReview(empCtx, {
        employee_id: EMPLOYEE_ID,
        review_month: "2026-12-01",
        output_quality: 4,
        attendance: 4,
        teamwork: 4,
        comment: "Attempted self-review",
      })
    ).rejects.toMatchObject({ status: 403 });
  });

  it("blocks employees from accessing another employee's profile or review (403)", async () => {
    const otherReview: PerformanceReviewRow = {
      id: "rev-other",
      employee_id: OTHER_EMPLOYEE_ID,
      manager_id: MANAGER_ID,
      review_month: "2026-12-01",
      output_quality: 4,
      attendance: 4,
      teamwork: 4,
      comment: "Private review",
      created_at: "2026-12-05T00:00:00Z",
      updated_at: "2026-12-05T00:00:00Z",
    };

    const supabaseMock = {
      from: () => ({
        select: () => ({
          eq: () => ({
            single: async () => ({ data: otherReview, error: null }),
          }),
        }),
      }),
    };

    const empCtx = makeCtx(employeeProfile, supabaseMock);

    await expect(
      getEmployeeDetail(empCtx, OTHER_EMPLOYEE_ID)
    ).rejects.toMatchObject({ status: 403 });

    await expect(
      getReviewById(empCtx, "rev-other")
    ).rejects.toMatchObject({ status: 403 });

    await expect(
      generateAiInsightForReview(empCtx, "rev-other")
    ).rejects.toMatchObject({ status: 403 });
  });

  it("blocks managers from reviewing unassigned employees (403)", async () => {
    const unassignedEmployee = {
      id: OTHER_EMPLOYEE_ID,
      role: "employee",
      manager_id: OTHER_MANAGER_ID,
    };

    const supabaseMock = {
      from: () => ({
        select: () => ({
          eq: () => ({
            single: async () => ({ data: unassignedEmployee, error: null }),
          }),
        }),
      }),
    };

    const mgrCtx = makeCtx(managerProfile, supabaseMock);

    await expect(
      createReview(mgrCtx, {
        employee_id: OTHER_EMPLOYEE_ID,
        review_month: "2026-12-01",
        output_quality: 4,
        attendance: 4,
        teamwork: 4,
        comment: "Unauthorized review",
      })
    ).rejects.toMatchObject({ status: 403 });

    await expect(getEmployeeDashboard(mgrCtx)).rejects.toMatchObject({
      status: 403,
    });
  });

  it("maps duplicate monthly review Postgres 23505 error to 409 Conflict", async () => {
    const supabaseMock = {
      from: (table: string) => {
        if (table === "profiles") {
          return {
            select: () => ({
              eq: () => ({
                single: async () => ({
                  data: {
                    id: EMPLOYEE_ID,
                    role: "employee",
                    manager_id: MANAGER_ID,
                  },
                  error: null,
                }),
              }),
            }),
          };
        }
        return {
          insert: () => ({
            select: () => ({
              single: async () => ({
                data: null,
                error: { code: "23505", message: "duplicate key value" },
              }),
            }),
          }),
        };
      },
    };

    const mgrCtx = makeCtx(managerProfile, supabaseMock);

    await expect(
      createReview(mgrCtx, {
        employee_id: EMPLOYEE_ID,
        review_month: "2026-12-01",
        output_quality: 5,
        attendance: 5,
        teamwork: 5,
        comment: "Duplicate attempt",
      })
    ).rejects.toMatchObject({ code: "DUPLICATE_REVIEW", status: 409 });
  });

  it("returns cached AI insight when input_hash matches and detects stale cache when review is edited", async () => {
    const review: PerformanceReviewRow = {
      id: "rev-1",
      employee_id: EMPLOYEE_ID,
      manager_id: MANAGER_ID,
      review_month: "2026-12-01",
      output_quality: 4,
      attendance: 5,
      teamwork: 4,
      comment: "Great consistency.",
      created_at: "2026-12-10T00:00:00Z",
      updated_at: "2026-12-10T00:00:00Z",
    };

    const matchingHash = computeReviewInputHash(review, []);
    const cachedRow = {
      id: "ai-1",
      review_id: "rev-1",
      summary: "Cached coaching summary.",
      strengths: ["Consistent attendance"],
      improvement_areas: ["Share weekly updates"],
      action_plan: [
        {
          action: "Send Friday summary",
          suggested_frequency: "Weekly",
          expected_outcome: "Clear visibility",
        },
      ],
      next_month_goal: "Achieve 5/5 output quality.",
      input_hash: matchingHash,
      generated_at: "2026-12-11T00:00:00Z",
    };

    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const buildSupabase = (reviewState: PerformanceReviewRow) => ({
      from: (table: string) => {
        if (table === "performance_reviews") {
          return {
            select: () => ({
              eq: () => ({
                single: async () => ({ data: reviewState, error: null }),
                lt: () => ({
                  order: () => ({
                    limit: () => ({
                      returns: async () => ({ data: [], error: null }),
                    }),
                  }),
                }),
              }),
            }),
          };
        }
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: cachedRow, error: null }),
            }),
          }),
        };
      },
    });

    const empCtx = makeCtx(employeeProfile, buildSupabase(review));
    const fresh = await generateAiInsightForReview(empCtx, "rev-1");
    expect(fresh.cached).toBe(true);
    expect(fresh.isStale).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();

    // Simulate manager updating the review -> input_hash changes -> isStale: true
    const editedCtx = makeCtx(
      employeeProfile,
      buildSupabase({ ...review, output_quality: 5 })
    );
    const staleCheck = await getAiInsightForReview(editedCtx, "rev-1");
    expect(staleCheck?.isStale).toBe(true);

    vi.unstubAllGlobals();
  });
});
