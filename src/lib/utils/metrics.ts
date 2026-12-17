export interface ScoreTriple {
  output_quality: number;
  attendance: number;
  teamwork: number;
}

export interface ScoreDeltas {
  output_quality: number | null;
  attendance: number | null;
  teamwork: number | null;
  overall: number | null;
}

/**
 * Computes deterministic rounded overall average (2 decimal places) across 3 dimensions.
 */
export function calculateOverallAverage(scores: ScoreTriple): number {
  const avg = (scores.output_quality + scores.attendance + scores.teamwork) / 3;
  return Number(avg.toFixed(2));
}

/**
 * Computes deterministic month-over-month deltas between latest and prior review.
 * Returns null values when prior review does not exist.
 */
export function calculateScoreDeltas(
  latest: ScoreTriple | null,
  previous: ScoreTriple | null
): ScoreDeltas {
  if (!latest || !previous) {
    return {
      output_quality: null,
      attendance: null,
      teamwork: null,
      overall: null,
    };
  }
  const latestAvg = calculateOverallAverage(latest);
  const previousAvg = calculateOverallAverage(previous);

  return {
    output_quality: Number((latest.output_quality - previous.output_quality).toFixed(2)),
    attendance: Number((latest.attendance - previous.attendance).toFixed(2)),
    teamwork: Number((latest.teamwork - previous.teamwork).toFixed(2)),
    overall: Number((latestAvg - previousAvg).toFixed(2)),
  };
}
