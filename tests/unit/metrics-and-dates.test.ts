import { describe, expect, it } from "vitest";
import {
  formatMonthLabel,
  normalizeReviewMonth,
  toYearMonth,
} from "@/lib/utils/dates";
import {
  calculateOverallAverage,
  calculateScoreDeltas,
} from "@/lib/utils/metrics";

describe("metrics calculations", () => {
  it("calculates deterministic overall average rounded to 2 decimal places", () => {
    expect(
      calculateOverallAverage({ output_quality: 5, attendance: 4, teamwork: 4 })
    ).toBe(4.33);
    expect(
      calculateOverallAverage({ output_quality: 4, attendance: 4, teamwork: 4 })
    ).toBe(4);
  });

  it("returns null deltas when no prior review exists", () => {
    expect(
      calculateScoreDeltas(
        { output_quality: 4, attendance: 5, teamwork: 4 },
        null
      )
    ).toEqual({
      output_quality: null,
      attendance: null,
      teamwork: null,
      overall: null,
    });
  });

  it("calculates month-over-month deltas accurately", () => {
    const deltas = calculateScoreDeltas(
      { output_quality: 5, attendance: 4, teamwork: 5 },
      { output_quality: 3, attendance: 4, teamwork: 4 }
    );
    expect(deltas.output_quality).toBe(2);
    expect(deltas.attendance).toBe(0);
    expect(deltas.teamwork).toBe(1);
    expect(deltas.overall).toBe(1);
  });
});

describe("date normalization utilities", () => {
  it("normalizes YYYY-MM and YYYY-MM-01 to YYYY-MM-01 without timezone shift", () => {
    expect(normalizeReviewMonth("2026-12")).toBe("2026-12-01");
    expect(normalizeReviewMonth("2026-01-15")).toBe("2026-01-01");
    expect(toYearMonth("2026-12-01")).toBe("2026-12");
  });

  it("rejects invalid month strings", () => {
    expect(() => normalizeReviewMonth("2026-13")).toThrow();
    expect(() => normalizeReviewMonth("invalid")).toThrow();
  });

  it("formats month labels in UTC cleanly", () => {
    expect(formatMonthLabel("2026-12-01")).toBe("December 2026");
    expect(formatMonthLabel("2026-01-01", true)).toBe("Jan 2026");
  });
});
