import { requireRole } from "@/lib/auth/guards";
import { EmployeeInsightsClient } from "@/components/dashboard/EmployeeInsightsClient";

export const dynamic = "force-dynamic";

export default async function EmployeeInsightsPage() {
  await requireRole("employee");
  return <EmployeeInsightsClient />;
}
