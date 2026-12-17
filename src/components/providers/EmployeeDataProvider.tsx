"use client";

import * as React from "react";
import type { AiCoachPayload, EmployeeDashboardData } from "@/types/api";

interface EmployeeDataContextValue {
  dashboard: EmployeeDashboardData;
  insightsByReviewId: Record<string, AiCoachPayload | null>;
  isRefreshing: boolean;
  error: string | null;
  refreshDashboard: () => Promise<void>;
  setInsightForReview: (reviewId: string, insight: AiCoachPayload | null) => void;
}

const EmployeeDataContext =
  React.createContext<EmployeeDataContextValue | null>(null);

export function EmployeeDataProvider({
  initialDashboard,
  initialInsights,
  children,
}: {
  initialDashboard: EmployeeDashboardData;
  initialInsights: Record<string, AiCoachPayload>;
  children: React.ReactNode;
}) {
  const [dashboard, setDashboard] =
    React.useState<EmployeeDashboardData>(initialDashboard);
  const [insightsByReviewId, setInsightsByReviewId] = React.useState<
    Record<string, AiCoachPayload | null>
  >(() => {
    const map: Record<string, AiCoachPayload | null> = {};
    for (const review of initialDashboard.timeline) {
      map[review.id] = initialInsights[review.id] ?? null;
    }
    return map;
  });
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const refreshDashboard = React.useCallback(async () => {
    setIsRefreshing(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard/employee", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || json.error || !json.data) {
        throw new Error(
          json.error?.message ?? "Failed to load your dashboard."
        );
      }
      setDashboard(json.data as EmployeeDashboardData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error while loading your performance dashboard."
      );
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  const setInsightForReview = React.useCallback(
    (reviewId: string, insight: AiCoachPayload | null) => {
      setInsightsByReviewId((prev) => ({ ...prev, [reviewId]: insight }));
    },
    []
  );

  const value = React.useMemo<EmployeeDataContextValue>(
    () => ({
      dashboard,
      insightsByReviewId,
      isRefreshing,
      error,
      refreshDashboard,
      setInsightForReview,
    }),
    [
      dashboard,
      insightsByReviewId,
      isRefreshing,
      error,
      refreshDashboard,
      setInsightForReview,
    ]
  );

  return (
    <EmployeeDataContext.Provider value={value}>
      {children}
    </EmployeeDataContext.Provider>
  );
}

export function useEmployeeData() {
  return React.useContext(EmployeeDataContext);
}
