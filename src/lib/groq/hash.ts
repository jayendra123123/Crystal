import { createHash } from "node:crypto";
import type { PerformanceReviewRow } from "@/types/database";

export interface ReviewHashSnapshot {
  review_month: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
}

function toSnapshot(row: PerformanceReviewRow): ReviewHashSnapshot {
  return {
    review_month: row.review_month,
    output_quality: row.output_quality,
    attendance: row.attendance,
    teamwork: row.teamwork,
    comment: row.comment.trim(),
  };
}

/**
 * Computes a deterministic SHA-256 fingerprint over the selected review and up
 * to three preceding reviews so any manager edit invalidates stale AI insights.
 */
export function computeReviewInputHash(
  selectedReview: PerformanceReviewRow,
  priorReviews: PerformanceReviewRow[]
): string {
  const canonicalPayload = {
    selected: toSnapshot(selectedReview),
    prior: priorReviews
      .slice(0, 3)
      .sort((a, b) => b.review_month.localeCompare(a.review_month))
      .map(toSnapshot),
  };

  return createHash("sha256")
    .update(JSON.stringify(canonicalPayload))
    .digest("hex");
}
