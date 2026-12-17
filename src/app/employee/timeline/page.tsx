import { requireRole } from "@/lib/auth/guards";
import { getEmployeeDashboard } from "@/services/dashboard.service";
import { EmployeeTimelineClient } from "@/components/dashboard/EmployeeTimelineClient";

export const dynamic = "force-dynamic";

export default async function EmployeeTimelinePage() {
  const ctx = await requireRole("employee");
  const initialData = await getEmployeeDashboard(ctx);
  return <EmployeeTimelineClient initialData={initialData} />;
}
