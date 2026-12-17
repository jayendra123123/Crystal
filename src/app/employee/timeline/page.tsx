import { requireRole } from "@/lib/auth/guards";
import { EmployeeTimelineClient } from "@/components/dashboard/EmployeeTimelineClient";

export const dynamic = "force-dynamic";

export default async function EmployeeTimelinePage() {
  await requireRole("employee");
  return <EmployeeTimelineClient />;
}
