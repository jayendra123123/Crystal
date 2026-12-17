import { apiSuccess } from "@/lib/utils/api-response";
import { handleRouteError, requireApiAuth } from "@/lib/utils/route-handler";
import { getEmployeeDashboard } from "@/services/dashboard.service";

export async function GET() {
  const { ctx, response } = await requireApiAuth();
  if (!ctx) return response!;

  try {
    const dashboard = await getEmployeeDashboard(ctx);
    return apiSuccess(dashboard);
  } catch (err) {
    return handleRouteError(err);
  }
}
