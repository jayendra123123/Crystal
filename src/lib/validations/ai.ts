import { z } from "zod";

export const generateAiInsightRequestSchema = z.object({
  reviewId: z.string().uuid("Valid review ID is required."),
  forceRefresh: z.boolean().optional().default(false),
});

export const aiActionItemSchema = z.object({
  action: z.string().trim().min(5).max(300),
  suggested_frequency: z.string().trim().min(2).max(120),
  expected_outcome: z.string().trim().min(5).max(300),
});

export const aiStructuredResponseSchema = z.object({
  summary: z.string().trim().min(10).max(1000),
  strengths: z.array(z.string().trim().min(3).max(250)).min(1).max(5),
  improvement_areas: z.array(z.string().trim().min(3).max(250)).min(1).max(5),
  action_plan: z.array(aiActionItemSchema).min(1).max(5),
  next_month_goal: z.string().trim().min(10).max(500),
});

export type AiStructuredResponse = z.infer<typeof aiStructuredResponseSchema>;
