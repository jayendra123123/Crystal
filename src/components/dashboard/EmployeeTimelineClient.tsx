"use client";

import * as React from "react";
import { ReviewTimeline } from "@/components/reviews/ReviewTimeline";
import { ErrorState } from "@/components/dashboard/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import type { EmployeeDashboardData } from "@/types/api";

export function EmployeeTimelineClient({
  initialData,
}: {
  initialData?: EmployeeDashboardData;
}) {
  const [data, setData] = React.useState<EmployeeDashboardData | null>(
    initialData ?? null
  );
  const [loading, setLoading] = React.useState(!initialData);
  const [error, setError] = React.useState<string | null>(null);

  const fetchData = React.useCallback(async () => {
    const res = await fetch("/api/dashboard/employee", { cache: "no-store" });
    const json = await res.json();
    if (!res.ok || json.error || !json.data) {
      throw new Error(
        json.error?.message ?? "Failed to load performance timeline."
      );
    }
    return json.data as EmployeeDashboardData;
  }, []);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchData();
      setData(payload);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error while loading performance timeline."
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
        if (!cancelled) setData(payload);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Network error while loading performance timeline."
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Performance Timeline
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Chronological record of all your monthly ratings and verbatim manager
          feedback, newest first.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      ) : error || !data ? (
        <ErrorState
          message={error ?? "Unable to load timeline."}
          onRetry={loadData}
        />
      ) : (
        <ReviewTimeline reviews={data.timeline} />
      )}
    </div>
  );
}
