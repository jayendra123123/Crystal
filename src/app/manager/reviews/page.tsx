import { requireRole } from "@/lib/auth/guards";
import { getManagerDashboard } from "@/services/dashboard.service";
import { ManagerDashboardClient } from "@/components/dashboard/ManagerDashboardClient";

export const dynamic = "force-dynamic";

export default async function ManagerReviewsPage() {
  const ctx = await requireRole("manager");
  const initialData = await getManagerDashboard(ctx);
  return <ManagerDashboardClient initialData={initialData} />;
}
