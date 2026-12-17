"use client";

import * as React from "react";
import { ReviewTimeline } from "@/components/reviews/ReviewTimeline";
import { ErrorState } from "@/components/dashboard/ErrorState";
import { useEmployeeData } from "@/components/providers/EmployeeDataProvider";

export function EmployeeTimelineClient() {
  const ctx = useEmployeeData();
  if (!ctx) return null;

  const { dashboard, error, refreshDashboard } = ctx;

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

      {error ? (
        <ErrorState message={error} onRetry={() => void refreshDashboard()} />
      ) : (
        <ReviewTimeline reviews={dashboard.timeline} />
      )}
    </div>
  );
}
