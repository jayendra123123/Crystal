import { NextRequest } from "next/server";
import { z } from "zod";
import { monthParamSchema } from "@/lib/validations/review";
import { apiSuccess } from "@/lib/utils/api-response";
import { handleRouteError, requireApiAuth } from "@/lib/utils/route-handler";
import { getManagerDashboard } from "@/services/dashboard.service";

const dashboardQuerySchema = z.object({
  month: monthParamSchema.optional(),
});

export async function GET(request: NextRequest) {
  const { ctx, response } = await requireApiAuth();
  if (!ctx) return response!;

  try {
    const { searchParams } = new URL(request.url);
    const parsed = dashboardQuerySchema.parse({
      month: searchParams.get("month") ?? undefined,
    });
    const dashboard = await getManagerDashboard(ctx, parsed.month);
    return apiSuccess(dashboard);
  } catch (err) {
    return handleRouteError(err);
  }
}
