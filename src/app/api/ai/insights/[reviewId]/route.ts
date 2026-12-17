import { NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess } from "@/lib/utils/api-response";
import { handleRouteError, requireApiAuth } from "@/lib/utils/route-handler";
import { getAiInsightForReview } from "@/services/ai-insights.service";

const reviewIdParamSchema = z.string().uuid("Invalid review ID.");

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ reviewId: string }> }
) {
  const { ctx, response } = await requireApiAuth();
  if (!ctx) return response!;

  try {
    const { reviewId } = await context.params;
    const validId = reviewIdParamSchema.parse(reviewId);
    const insight = await getAiInsightForReview(ctx, validId);
    return apiSuccess(insight);
  } catch (err) {
    return handleRouteError(err);
  }
}
