import { NextRequest } from "next/server";
import { generateAiInsightRequestSchema } from "@/lib/validations/ai";
import { apiSuccess } from "@/lib/utils/api-response";
import { handleRouteError, requireApiAuth } from "@/lib/utils/route-handler";
import { generateAiInsightForReview } from "@/services/ai-insights.service";

export async function POST(request: NextRequest) {
  const { ctx, response } = await requireApiAuth();
  if (!ctx) return response!;

  try {
    const body = await request.json();
    const parsed = generateAiInsightRequestSchema.parse(body);
    const insight = await generateAiInsightForReview(
      ctx,
      parsed.reviewId,
      parsed.forceRefresh
    );
    return apiSuccess(insight);
  } catch (err) {
    return handleRouteError(err);
  }
}
