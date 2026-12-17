"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export const RATING_LABELS: Record<number, { short: string; description: string }> = {
  1: { short: "Needs Focus", description: "Needs significant improvement" },
  2: { short: "Developing", description: "Below expectations" },
  3: { short: "Solid", description: "Meets expectations" },
  4: { short: "Strong", description: "Exceeds expectations" },
  5: { short: "Exceptional", description: "Consistently outstanding" },
};

interface RatingSelectorProps {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  error?: string;
}

/**
 * Accessible 1-5 rating selector using a WAI-ARIA radiogroup with arrow-key support
 * and descriptive performance labels for each score.
 */
export function RatingSelector({
  id,
  label,
  value,
  onChange,
  disabled = false,
  error,
}: RatingSelectorProps) {
  const buttonRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    score: number
  ) => {
    if (disabled) return;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = score < 5 ? score + 1 : 1;
      onChange(next);
      buttonRefs.current[next - 1]?.focus();
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      const prev = score > 1 ? score - 1 : 5;
      onChange(prev);
      buttonRefs.current[prev - 1]?.focus();
    }
  };

  const selectedInfo = RATING_LABELS[value];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span id={`${id}-label`} className="text-sm font-medium text-slate-800">
          {label}
        </span>
        {selectedInfo && (
          <span className="text-xs font-medium text-[#0f2744]">
            {value}/5 — {selectedInfo.description}
          </span>
        )}
      </div>

      <div
        role="radiogroup"
        aria-labelledby={`${id}-label`}
        className="grid grid-cols-5 gap-2"
      >
        {[1, 2, 3, 4, 5].map((score) => {
          const isSelected = value === score;
          const info = RATING_LABELS[score];
          return (
            <button
              key={score}
              ref={(el) => {
                buttonRefs.current[score - 1] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={`${label}: ${score} out of 5, ${info.description}`}
              tabIndex={isSelected || (value < 1 && score === 1) ? 0 : -1}
              disabled={disabled}
              onClick={() => onChange(score)}
              onKeyDown={(e) => handleKeyDown(e, score)}
              className={cn(
                "flex flex-col items-center justify-center rounded-lg border px-2 py-2.5 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3a5f] focus-visible:ring-offset-1 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
                isSelected
                  ? "border-[#0f2744] bg-[#0f2744] text-white shadow-xs"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              )}
            >
              <span className="text-base font-bold tabular-nums">{score}</span>
              <span
                className={cn(
                  "mt-0.5 text-[10px] font-medium leading-tight",
                  isSelected ? "text-slate-200" : "text-slate-500"
                )}
              >
                {info.short}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
