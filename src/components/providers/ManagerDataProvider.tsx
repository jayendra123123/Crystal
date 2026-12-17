"use client";

import * as React from "react";
import type {
  EmployeeDirectoryItem,
  ManagerDashboardData,
  ReviewDTO,
} from "@/types/api";
import type { ProfileRow } from "@/types/database";

export interface EmployeeHistoryDetail {
  profile: ProfileRow;
  reviews: ReviewDTO[];
}

interface ManagerDataContextValue {
  month: string;
  dashboard: ManagerDashboardData;
  employees: EmployeeDirectoryItem[];
  isRefreshing: boolean;
  error: string | null;
  selectMonth: (nextMonth: string) => void;
  refreshMonth: (targetMonth?: string) => Promise<void>;
  invalidateAll: () => void;
  getEmployeeHistory: (
    employeeId: string,
    force?: boolean
  ) => Promise<EmployeeHistoryDetail>;
  prefetchEmployeeHistory: (employeeId: string) => void;
}

const ManagerDataContext = React.createContext<ManagerDataContextValue | null>(
  null
);

const CACHE_TTL_MS = 30_000;

export function ManagerDataProvider({
  initialDashboard,
  children,
}: {
  initialDashboard: ManagerDashboardData;
  children: React.ReactNode;
}) {
  const [month, setMonth] = React.useState<string>(initialDashboard.month);
  const [dashboard, setDashboard] =
    React.useState<ManagerDashboardData>(initialDashboard);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const monthCacheRef = React.useRef<
    Map<string, { data: ManagerDashboardData; fetchedAt: number }>
  >(new Map([[initialDashboard.month, { data: initialDashboard, fetchedAt: 0 }]]));

  React.useEffect(() => {
    const entry = monthCacheRef.current.get(initialDashboard.month);
    if (entry && entry.fetchedAt === 0) {
      entry.fetchedAt = Date.now();
    }
  }, [initialDashboard.month]);

  const historyCacheRef = React.useRef<Map<string, EmployeeHistoryDetail>>(
    new Map()
  );
  const inflightHistoryRef = React.useRef<
    Map<string, Promise<EmployeeHistoryDetail>>
  >(new Map());

  const fetchMonthFromApi = React.useCallback(
    async (targetMonth: string, background = false) => {
      if (!background) {
        setIsRefreshing(true);
        setError(null);
      }
      try {
        const res = await fetch(
          `/api/dashboard/manager?month=${encodeURIComponent(targetMonth)}`,
          { cache: "no-store" }
        );
        const json = await res.json();
        if (!res.ok || json.error || !json.data) {
          throw new Error(
            json.error?.message ?? "Failed to load manager dashboard."
          );
        }
        const nextData = json.data as ManagerDashboardData;
        monthCacheRef.current.set(targetMonth, {
          data: nextData,
          fetchedAt: Date.now(),
        });
        setDashboard((curr) =>
          curr.month === targetMonth || !background ? nextData : curr
        );
        setError(null);
      } catch (err) {
        if (!background) {
          setError(
            err instanceof Error
              ? err.message
              : "Network error while loading manager dashboard."
          );
        }
      } finally {
        if (!background) {
          setIsRefreshing(false);
        }
      }
    },
    []
  );

  const selectMonth = React.useCallback(
    (nextMonth: string) => {
      setMonth(nextMonth);
      setError(null);
      const cached = monthCacheRef.current.get(nextMonth);
      if (cached) {
        setDashboard(cached.data);
        if (Date.now() - cached.fetchedAt > CACHE_TTL_MS) {
          void fetchMonthFromApi(nextMonth, true);
        }
        return;
      }
      void fetchMonthFromApi(nextMonth, false);
    },
    [fetchMonthFromApi]
  );

  const refreshMonth = React.useCallback(
    async (targetMonth?: string) => {
      const target = targetMonth ?? month;
      monthCacheRef.current.delete(target);
      await fetchMonthFromApi(target, false);
    },
    [month, fetchMonthFromApi]
  );

  const invalidateAll = React.useCallback(() => {
    monthCacheRef.current.clear();
    historyCacheRef.current.clear();
  }, []);

  const getEmployeeHistory = React.useCallback(
    async (employeeId: string, force = false): Promise<EmployeeHistoryDetail> => {
      if (!force) {
        const cached = historyCacheRef.current.get(employeeId);
        if (cached) return cached;
      }

      const existing = inflightHistoryRef.current.get(employeeId);
      if (existing) return existing;

      const promise = (async () => {
        const res = await fetch(`/api/employees/${employeeId}`, {
          cache: "no-store",
        });
        const json = await res.json();
        if (!res.ok || json.error || !json.data) {
          throw new Error(json.error?.message ?? "Failed to load history.");
        }
        const detail = json.data as EmployeeHistoryDetail;
        historyCacheRef.current.set(employeeId, detail);
        return detail;
      })();

      inflightHistoryRef.current.set(employeeId, promise);
      try {
        return await promise;
      } finally {
        inflightHistoryRef.current.delete(employeeId);
      }
    },
    []
  );

  const prefetchEmployeeHistory = React.useCallback(
    (employeeId: string) => {
      if (historyCacheRef.current.has(employeeId)) return;
      void getEmployeeHistory(employeeId).catch(() => {});
    },
    [getEmployeeHistory]
  );

  const value = React.useMemo<ManagerDataContextValue>(
    () => ({
      month,
      dashboard,
      employees: dashboard.employees,
      isRefreshing,
      error,
      selectMonth,
      refreshMonth,
      invalidateAll,
      getEmployeeHistory,
      prefetchEmployeeHistory,
    }),
    [
      month,
      dashboard,
      isRefreshing,
      error,
      selectMonth,
      refreshMonth,
      invalidateAll,
      getEmployeeHistory,
      prefetchEmployeeHistory,
    ]
  );

  return (
    <ManagerDataContext.Provider value={value}>
      {children}
    </ManagerDataContext.Provider>
  );
}

export function useManagerData() {
  const ctx = React.useContext(ManagerDataContext);
  if (!ctx) {
    throw new Error("useManagerData must be used inside ManagerDataProvider.");
  }
  return ctx;
}
