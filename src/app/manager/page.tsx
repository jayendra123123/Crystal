import { requireRole } from "@/lib/auth/guards";
import { ManagerDashboardClient } from "@/components/dashboard/ManagerDashboardClient";

export const dynamic = "force-dynamic";

export default async function ManagerHomePage() {
  await requireRole("manager");
  return <ManagerDashboardClient />;
}
