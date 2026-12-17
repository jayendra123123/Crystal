"use client";

import * as React from "react";
import { Sparkles } from "lucide-react";
import { AiCoachPanel } from "@/components/ai/AiCoachPanel";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { ErrorState } from "@/components/dashboard/ErrorState";
import { useEmployeeData } from "@/components/providers/EmployeeDataProvider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatMonthLabel } from "@/lib/utils/dates";

export function EmployeeInsightsClient() {
  const ctx = useEmployeeData();
  const timeline = ctx?.dashboard.timeline ?? [];
  const [selectedReviewId, setSelectedReviewId] = React.useState<string>(
    () => timeline[0]?.id ?? ""
  );

  if (!ctx) return null;

  const { dashboard, error, refreshDashboard } = ctx;
  const activeReview =
    dashboard.timeline.find((r) => r.id === selectedReviewId) ??
    dashboard.timeline[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            AI Performance Coach
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Select any reviewed month to generate or review your personalized
            development action plan.
          </p>
        </div>

        {dashboard.timeline.length > 0 && (
          <Select
            value={activeReview?.id ?? ""}
            onValueChange={setSelectedReviewId}
          >
            <SelectTrigger className="w-56 bg-white">
              <SelectValue placeholder="Select reviewed month" />
            </SelectTrigger>
            <SelectContent>
              {dashboard.timeline.map((rev) => (
                <SelectItem key={rev.id} value={rev.id}>
                  {formatMonthLabel(rev.review_month)} (Avg{" "}
                  {rev.overall_average.toFixed(1)})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => void refreshDashboard()} />
      ) : dashboard.timeline.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-5 w-5" />}
          title="No reviews available for coaching yet"
          description="Once your manager submits a monthly performance review, you can generate personalized AI coaching insights here."
        />
      ) : (
        <AiCoachPanel
          key={activeReview?.id ?? "none"}
          reviewId={activeReview?.id ?? null}
          reviewMonth={activeReview?.review_month ?? null}
        />
      )}
    </div>
  );
}
