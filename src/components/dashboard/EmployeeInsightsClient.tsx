"use client";

import * as React from "react";
import { Sparkles } from "lucide-react";
import { AiCoachPanel } from "@/components/ai/AiCoachPanel";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { ErrorState } from "@/components/dashboard/ErrorState";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMonthLabel } from "@/lib/utils/dates";
import type { AiCoachPayload, EmployeeDashboardData } from "@/types/api";

export function EmployeeInsightsClient({
  initialData,
  initialInsight,
}: {
  initialData?: EmployeeDashboardData;
  initialInsight?: AiCoachPayload | null;
}) {
  const [data, setData] = React.useState<EmployeeDashboardData | null>(
    initialData ?? null
  );
  const [selectedReviewId, setSelectedReviewId] = React.useState<string>(
    initialData?.timeline[0]?.id ?? ""
  );
  const [loading, setLoading] = React.useState(!initialData);
  const [error, setError] = React.useState<string | null>(null);

  const fetchData = React.useCallback(async () => {
    const res = await fetch("/api/dashboard/employee", { cache: "no-store" });
    const json = await res.json();
    if (!res.ok || json.error || !json.data) {
      throw new Error(json.error?.message ?? "Failed to load reviews.");
    }
    return json.data as EmployeeDashboardData;
  }, []);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchData();
      setData(payload);
      if (payload.timeline.length > 0) {
        setSelectedReviewId((prev) => prev || payload.timeline[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error while loading reviews."
      );
    } finally {
      setLoading(false);
    }
  }, [fetchData]);

  React.useEffect(() => {
    if (initialData) return;
    let cancelled = false;
    fetchData()
      .then((payload) => {
        if (cancelled) return;
        setData(payload);
        if (payload.timeline.length > 0) {
          setSelectedReviewId((prev) => prev || payload.timeline[0].id);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Network error while loading reviews."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchData, initialData]);

  const activeReview = data?.timeline.find((r) => r.id === selectedReviewId);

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

        {data && data.timeline.length > 0 && (
          <Select value={selectedReviewId} onValueChange={setSelectedReviewId}>
            <SelectTrigger className="w-56 bg-white">
              <SelectValue placeholder="Select reviewed month" />
            </SelectTrigger>
            <SelectContent>
              {data.timeline.map((rev) => (
                <SelectItem key={rev.id} value={rev.id}>
                  {formatMonthLabel(rev.review_month)} (Avg{" "}
                  {rev.overall_average.toFixed(1)})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : error || !data ? (
        <ErrorState
          message={error ?? "Unable to load AI Coach."}
          onRetry={loadData}
        />
      ) : data.timeline.length === 0 ? (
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
          initialInsight={
            activeReview && activeReview.id === initialData?.timeline[0]?.id
              ? initialInsight
              : undefined
          }
        />
      )}
    </div>
  );
}
