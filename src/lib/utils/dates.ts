/**
 * Utilities for normalizing and formatting review months as YYYY-MM-01 strings
 * without local-timezone date shifting.
 */

const MONTH_PREFIX_REGEX = /^(\d{4})-(0[1-9]|1[0-2])(?:-\d{2})?$/;

/**
 * Returns the current UTC/local calendar month formatted as YYYY-MM.
 */
export function getCurrentYearMonth(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

/**
 * Normalizes a YYYY-MM or YYYY-MM-01 string into YYYY-MM-01 for PostgreSQL DATE storage.
 * Throws an Error if the input is not a valid calendar month string.
 */
export function normalizeReviewMonth(input: string): string {
  const match = MONTH_PREFIX_REGEX.exec(input.trim());
  if (!match) {
    throw new Error("Invalid review month format. Expected YYYY-MM.");
  }
  return `${match[1]}-${match[2]}-01`;
}

/**
 * Converts YYYY-MM-01 or YYYY-MM into YYYY-MM for select controls and URL query params.
 */
export function toYearMonth(input: string): string {
  const match = MONTH_PREFIX_REGEX.exec(input.trim());
  if (!match) {
    throw new Error("Invalid review month format.");
  }
  return `${match[1]}-${match[2]}`;
}

/**
 * Formats YYYY-MM or YYYY-MM-01 into human-readable "December 2026" without TZ shift.
 */
export function formatMonthLabel(input: string, short = false): string {
  const match = MONTH_PREFIX_REGEX.exec(input.trim());
  if (!match) return input;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const utcDate = new Date(Date.UTC(year, monthIndex, 1));
  return new Intl.DateTimeFormat("en-US", {
    month: short ? "short" : "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(utcDate);
}

/**
 * Builds an array of the last N months (including current month) in YYYY-MM format, newest first.
 */
export function getRecentMonths(count = 12): string[] {
  const now = new Date();
  const months: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    months.push(`${y}-${m}`);
  }
  return months;
}
