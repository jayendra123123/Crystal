import { requireRole } from "@/lib/auth/guards";
import { EmployeeDashboardClient } from "@/components/dashboard/EmployeeDashboardClient";

export const dynamic = "force-dynamic";

export default async function EmployeeHomePage() {
  await requireRole("employee");
  return <EmployeeDashboardClient />;
}
