import { requireRole } from "@/lib/auth/guards";
import { getEmployeeDashboard } from "@/services/dashboard.service";
import { getAiInsightForReview } from "@/services/ai-insights.service";
import { EmployeeInsightsClient } from "@/components/dashboard/EmployeeInsightsClient";

export const dynamic = "force-dynamic";

export default async function EmployeeInsightsPage() {
  const ctx = await requireRole("employee");
  const initialData = await getEmployeeDashboard(ctx);
  const initialInsight = initialData.latestReview
    ? await getAiInsightForReview(ctx, initialData.latestReview.id)
    : null;
  return (
    <EmployeeInsightsClient
      initialData={initialData}
      initialInsight={initialInsight}
    />
  );
}
