import { requireRole } from "@/lib/auth/guards";
import {
  getEmployeeDashboard,
  getEmployeeInsightsMap,
} from "@/services/dashboard.service";
import { AppShell } from "@/components/layout/AppShell";
import { EmployeeDataProvider } from "@/components/providers/EmployeeDataProvider";
import type { PerformanceReviewRow } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function EmployeeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireRole("employee");
  const initialDashboard = await getEmployeeDashboard(ctx);

  const timelineRows: PerformanceReviewRow[] = initialDashboard.timeline.map(
    (item) => ({
      id: item.id,
      employee_id: item.employee_id,
      manager_id: item.manager_id,
      review_month: item.review_month,
      output_quality: item.output_quality,
      attendance: item.attendance,
      teamwork: item.teamwork,
      comment: item.comment,
      created_at: item.created_at,
      updated_at: item.updated_at,
    })
  );
  const initialInsights = await getEmployeeInsightsMap(ctx, timelineRows);

  return (
    <AppShell
      user={{
        id: ctx.profile.id,
        fullName: ctx.profile.full_name,
        email: ctx.profile.email,
        role: ctx.profile.role,
        department: ctx.profile.department,
        designation: ctx.profile.designation,
      }}
    >
      <EmployeeDataProvider
        initialDashboard={initialDashboard}
        initialInsights={initialInsights}
      >
        {children}
      </EmployeeDataProvider>
    </AppShell>
  );
}
