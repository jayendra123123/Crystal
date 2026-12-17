import { NextRequest } from "next/server";
import { z } from "zod";
import {
  createReviewSchema,
  monthParamSchema,
} from "@/lib/validations/review";
import { apiSuccess } from "@/lib/utils/api-response";
import { handleRouteError, requireApiAuth } from "@/lib/utils/route-handler";
import { createReview, listReviews } from "@/services/reviews.service";

const listQuerySchema = z.object({
  month: monthParamSchema.optional(),
  employeeId: z.string().uuid().optional(),
});

export async function GET(request: NextRequest) {
  const { ctx, response } = await requireApiAuth();
  if (!ctx) return response!;

  try {
    const { searchParams } = new URL(request.url);
    const parsed = listQuerySchema.parse({
      month: searchParams.get("month") ?? undefined,
      employeeId: searchParams.get("employeeId") ?? undefined,
    });
    const reviews = await listReviews(ctx, parsed);
    return apiSuccess(reviews);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(request: NextRequest) {
  const { ctx, response } = await requireApiAuth();
  if (!ctx) return response!;

  try {
    const body = await request.json();
    const parsed = createReviewSchema.parse(body);
    const created = await createReview(ctx, parsed);
    return apiSuccess(created, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
