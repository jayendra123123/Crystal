import { requireRole } from "@/lib/auth/guards";
import { listAssignedEmployees } from "@/services/employees.service";
import { ManagerEmployeesClient } from "@/components/dashboard/ManagerEmployeesClient";

export const dynamic = "force-dynamic";

export default async function ManagerEmployeesPage() {
  const ctx = await requireRole("manager");
  const initialData = await listAssignedEmployees(ctx, {});
  return <ManagerEmployeesClient initialData={initialData} />;
}
