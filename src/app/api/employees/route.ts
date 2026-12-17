import { NextRequest } from "next/server";
import { employeesQuerySchema } from "@/lib/validations/review";
import { apiSuccess } from "@/lib/utils/api-response";
import { handleRouteError, requireApiAuth } from "@/lib/utils/route-handler";
import { listAssignedEmployees } from "@/services/employees.service";

export async function GET(request: NextRequest) {
  const { ctx, response } = await requireApiAuth();
  if (!ctx) return response!;

  try {
    const { searchParams } = new URL(request.url);
    const parsed = employeesQuerySchema.parse({
      month: searchParams.get("month") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      department: searchParams.get("department") ?? undefined,
      status: searchParams.get("status") ?? undefined,
    });

    const employees = await listAssignedEmployees(ctx, parsed);
    return apiSuccess(employees);
  } catch (err) {
    return handleRouteError(err);
  }
}
