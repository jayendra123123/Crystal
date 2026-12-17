import { describe, expect, it } from "vitest";
import { createReviewSchema, updateReviewSchema } from "@/lib/validations/review";
import { aiStructuredResponseSchema } from "@/lib/validations/ai";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("review validation schemas", () => {
  it("accepts a valid review payload and normalizes review_month", () => {
    const parsed = createReviewSchema.parse({
      employee_id: VALID_UUID,
      review_month: "2026-12",
      output_quality: 5,
      attendance: 4,
      teamwork: 5,
      comment: "Consistently strong execution across cold-chain deliveries.",
    });

    expect(parsed.review_month).toBe("2026-12-01");
  });

  it("rejects ratings below 1 or above 5 and non-integers", () => {
    for (const badScore of [0, 6, 3.5, -1]) {
      const result = createReviewSchema.safeParse({
        employee_id: VALID_UUID,
        review_month: "2026-12",
        output_quality: badScore,
        attendance: 4,
        teamwork: 4,
        comment: "Valid comment text.",
      });
      expect(result.success).toBe(false);
    }
  });

  it("rejects blank or whitespace-only manager comments", () => {
    const result = createReviewSchema.safeParse({
      employee_id: VALID_UUID,
      review_month: "2026-12",
      output_quality: 4,
      attendance: 4,
      teamwork: 4,
      comment: "   ",
    });
    expect(result.success).toBe(false);
  });

  it("requires at least one field on review update", () => {
    expect(updateReviewSchema.safeParse({}).success).toBe(false);
    expect(updateReviewSchema.safeParse({ attendance: 5 }).success).toBe(true);
  });
});

describe("AI structured output schema", () => {
  it("accepts valid structured coaching payload", () => {
    const res = aiStructuredResponseSchema.safeParse({
      summary: "Strong progress in output quality and teamwork this month.",
      strengths: ["Reliable delivery under tight deadlines"],
      improvement_areas: ["Document shift handoffs proactively"],
      action_plan: [
        {
          action: "Use a standardized handoff checklist before shift end",
          suggested_frequency: "Daily",
          expected_outcome: "Fewer follow-up questions across shift transitions",
        },
      ],
      next_month_goal:
        "Maintain 5/5 output quality while completing handoff notes 100% of shifts.",
    });
    expect(res.success).toBe(true);
  });

  it("rejects incomplete AI JSON objects", () => {
    expect(
      aiStructuredResponseSchema.safeParse({ summary: "Too short" }).success
    ).toBe(false);
  });
});
