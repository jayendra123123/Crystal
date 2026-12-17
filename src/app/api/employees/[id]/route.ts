import { NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess } from "@/lib/utils/api-response";
import { handleRouteError, requireApiAuth } from "@/lib/utils/route-handler";
import { getEmployeeDetail } from "@/services/employees.service";

const uuidParamSchema = z.string().uuid("Invalid employee ID.");

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { ctx, response } = await requireApiAuth();
  if (!ctx) return response!;

  try {
    const { id } = await context.params;
    const validId = uuidParamSchema.parse(id);
    const detail = await getEmployeeDetail(ctx, validId);
    return apiSuccess(detail);
  } catch (err) {
    return handleRouteError(err);
  }
}
