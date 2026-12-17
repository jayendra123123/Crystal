import { NextRequest } from "next/server";
import { z } from "zod";
import { updateReviewSchema } from "@/lib/validations/review";
import { apiSuccess } from "@/lib/utils/api-response";
import { handleRouteError, requireApiAuth } from "@/lib/utils/route-handler";
import { getReviewById, updateReview } from "@/services/reviews.service";

const uuidParamSchema = z.string().uuid("Invalid review ID.");

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { ctx, response } = await requireApiAuth();
  if (!ctx) return response!;

  try {
    const { id } = await context.params;
    const validId = uuidParamSchema.parse(id);
    const review = await getReviewById(ctx, validId);
    return apiSuccess(review);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { ctx, response } = await requireApiAuth();
  if (!ctx) return response!;

  try {
    const { id } = await context.params;
    const validId = uuidParamSchema.parse(id);
    const body = await request.json();
    const parsed = updateReviewSchema.parse(body);
    const updated = await updateReview(ctx, validId, parsed);
    return apiSuccess(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}
