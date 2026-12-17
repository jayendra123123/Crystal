import { z } from "zod";
import { normalizeReviewMonth } from "@/lib/utils/dates";

const MONTH_INPUT_REGEX = /^\d{4}-(0[1-9]|1[0-2])(-01)?$/;

export const monthParamSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Month must be formatted as YYYY-MM.");

export const ratingScoreSchema = z
  .number({
    required_error: "Rating is required.",
    invalid_type_error: "Rating must be a whole number between 1 and 5.",
  })
  .int("Rating must be a whole number.")
  .min(1, "Minimum rating is 1.")
  .max(5, "Maximum rating is 5.");

export const reviewCommentSchema = z
  .string({ required_error: "Written manager comment is required." })
  .trim()
  .min(3, "Comment must be at least 3 characters.")
  .max(2000, "Comment cannot exceed 2000 characters.");

export const createReviewSchema = z.object({
  employee_id: z.string().uuid("Valid employee ID is required."),
  review_month: z
    .string()
    .regex(MONTH_INPUT_REGEX, "Review month must be YYYY-MM or YYYY-MM-01.")
    .transform((val) => normalizeReviewMonth(val)),
  output_quality: ratingScoreSchema,
  attendance: ratingScoreSchema,
  teamwork: ratingScoreSchema,
  comment: reviewCommentSchema,
});

export const updateReviewSchema = z
  .object({
    output_quality: ratingScoreSchema.optional(),
    attendance: ratingScoreSchema.optional(),
    teamwork: ratingScoreSchema.optional(),
    comment: reviewCommentSchema.optional(),
  })
  .refine(
    (data) =>
      data.output_quality !== undefined ||
      data.attendance !== undefined ||
      data.teamwork !== undefined ||
      data.comment !== undefined,
    {
      message: "At least one field must be provided to update a review.",
    }
  );

export const employeesQuerySchema = z.object({
  month: monthParamSchema.optional(),
  search: z.string().trim().max(100).optional(),
  department: z.string().trim().max(100).optional(),
  status: z.enum(["all", "completed", "pending"]).optional().default("all"),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>;
export type EmployeesQueryInput = z.infer<typeof employeesQuerySchema>;
