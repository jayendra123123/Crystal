import { requireRole } from "@/lib/auth/guards";
import { ManagerEmployeesClient } from "@/components/dashboard/ManagerEmployeesClient";

export const dynamic = "force-dynamic";

export default async function ManagerEmployeesPage() {
  await requireRole("manager");
  return <ManagerEmployeesClient />;
}
