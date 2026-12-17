"use client";

import * as React from "react";
import {
  CheckCircle2,
  ClipboardPlus,
  Clock,
  Edit3,
  Eye,
  Percent,
  Search,
  Users,
} from "lucide-react";
import { KpiCard, KpiCardSkeleton } from "@/components/dashboard/KpiCard";
import { MonthSelector } from "@/components/dashboard/MonthSelector";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { ErrorState } from "@/components/dashboard/ErrorState";
import {
  ReviewFormDialog,
  type ReviewDialogMode,
} from "@/components/reviews/ReviewFormDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMonthLabel, getCurrentYearMonth } from "@/lib/utils/dates";
import type { EmployeeDirectoryItem, ManagerDashboardData } from "@/types/api";

export function ManagerDashboardClient({
  initialData,
}: {
  initialData?: ManagerDashboardData;
}) {
  const [month, setMonth] = React.useState<string>(
    () => initialData?.month ?? getCurrentYearMonth()
  );
  const [search, setSearch] = React.useState("");
  const [department, setDepartment] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState<
    "all" | "completed" | "pending"
  >("all");

  const [data, setData] = React.useState<ManagerDashboardData | null>(
    initialData ?? null
  );
  const [loading, setLoading] = React.useState(!initialData);
  const [error, setError] = React.useState<string | null>(null);
  const skippedInitialFetch = React.useRef(Boolean(initialData));

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [dialogMode, setDialogMode] = React.useState<ReviewDialogMode>("create");
  const [activeEmployee, setActiveEmployee] =
    React.useState<EmployeeDirectoryItem | null>(null);

  const fetchDashboard = React.useCallback(async (targetMonth: string) => {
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
    return json.data as ManagerDashboardData;
  }, []);

  const loadDashboard = React.useCallback(
    async (targetMonth: string) => {
      setLoading(true);
      setError(null);
      try {
        const payload = await fetchDashboard(targetMonth);
        setData(payload);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Network error while loading manager dashboard."
        );
      } finally {
        setLoading(false);
      }
    },
    [fetchDashboard]
  );

  React.useEffect(() => {
    if (skippedInitialFetch.current) {
      skippedInitialFetch.current = false;
      return;
    }
    let cancelled = false;
    fetchDashboard(month)
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Network error while loading manager dashboard."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [month, fetchDashboard]);

  const handleMonthChange = (nextMonth: string) => {
    setLoading(true);
    setError(null);
    setMonth(nextMonth);
  };

  const filteredEmployees = React.useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.employees.filter((emp) => {
      if (
        q &&
        !emp.full_name.toLowerCase().includes(q) &&
        !emp.designation.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (department !== "all" && emp.department !== department) {
        return false;
      }
      if (statusFilter !== "all" && emp.review_status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [data, search, department, statusFilter]);

  const openReviewModal = (
    mode: ReviewDialogMode,
    employee: EmployeeDirectoryItem | null
  ) => {
    setDialogMode(mode);
    setActiveEmployee(employee);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Team Performance Reviews
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Monthly review cycle for{" "}
            <span className="font-medium text-slate-700">
              {formatMonthLabel(month)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <MonthSelector value={month} onChange={handleMonthChange} />
          <Button
            type="button"
            onClick={() => openReviewModal("create", null)}
            disabled={loading || !data || data.employees.length === 0}
          >
            <ClipboardPlus className="h-4 w-4" />
            Create Review
          </Button>
        </div>
      </div>

      {/* Error State */}
      {error && !loading && (
        <ErrorState
          title="Unable to load dashboard"
          message={error}
          onRetry={() => loadDashboard(month)}
        />
      )}

      {/* KPI Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCardSkeleton />
          <KpiCardSkeleton />
          <KpiCardSkeleton />
          <KpiCardSkeleton />
        </div>
      ) : data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            title="Total Employees"
            value={data.totalEmployees}
            subtitle="Assigned direct reports"
            icon={<Users className="h-5 w-5" />}
            accent="navy"
          />
          <KpiCard
            title="Completed Reviews"
            value={data.completedReviews}
            subtitle={`For ${formatMonthLabel(month, true)}`}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="emerald"
          />
          <KpiCard
            title="Pending Reviews"
            value={data.pendingReviews}
            subtitle="Awaiting feedback"
            icon={<Clock className="h-5 w-5" />}
            accent="amber"
          />
          <KpiCard
            title="Completion Rate"
            value={`${data.completionPercentage}%`}
            subtitle={`${data.completedReviews} of ${data.totalEmployees} completed`}
            icon={<Percent className="h-5 w-5" />}
            accent="navy"
          />
        </div>
      ) : null}

      {/* Directory Table & Filters */}
      {!error && (
        <Card>
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <CardTitle>Employee Directory</CardTitle>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
                <div className="relative w-full sm:w-56">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    aria-label="Search by employee name"
                    placeholder="Search employee..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>

                <Select value={department} onValueChange={setDepartment}>
                  <SelectTrigger
                    aria-label="Filter by department"
                    className="w-full sm:w-48 bg-white"
                  >
                    <SelectValue placeholder="All departments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All departments</SelectItem>
                    {(data?.departments ?? []).map((dept) => (
                      <SelectItem key={dept} value={dept}>
                        {dept}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Tabs
                  value={statusFilter}
                  onValueChange={(v) =>
                    setStatusFilter(v as "all" | "completed" | "pending")
                  }
                >
                  <TabsList>
                    <TabsTrigger value="all">All</TabsTrigger>
                    <TabsTrigger value="completed">Completed</TabsTrigger>
                    <TabsTrigger value="pending">Pending</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {loading ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-12 w-full" />
                ))}
              </div>
            ) : filteredEmployees.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<Users className="h-5 w-5" />}
                  title="No matching employees"
                  description={
                    data && data.employees.length === 0
                      ? "No employees are currently assigned to your account."
                      : "Try clearing your search query or adjusting the department/status filters."
                  }
                  action={
                    search || department !== "all" || statusFilter !== "all" ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSearch("");
                          setDepartment("all");
                          setStatusFilter("all");
                        }}
                      >
                        Reset filters
                      </Button>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Employee</TableHead>
                        <TableHead>Designation</TableHead>
                        <TableHead>Department</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Scores (Q / A / T)</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredEmployees.map((emp) => (
                        <TableRow key={emp.id}>
                          <TableCell className="font-medium text-slate-900">
                            {emp.full_name}
                          </TableCell>
                          <TableCell className="text-slate-600">
                            {emp.designation}
                          </TableCell>
                          <TableCell>
                            <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                              {emp.department}
                            </span>
                          </TableCell>
                          <TableCell>
                            <StatusBadge
                              completed={emp.review_status === "completed"}
                            />
                          </TableCell>
                          <TableCell className="tabular-nums text-xs text-slate-600">
                            {emp.review ? (
                              <span className="font-medium text-slate-800">
                                {emp.review.output_quality} /{" "}
                                {emp.review.attendance} /{" "}
                                {emp.review.teamwork}{" "}
                                <span className="text-slate-400">
                                  ({emp.review.overall_average.toFixed(1)})
                                </span>
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {emp.review ? (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openReviewModal("view", emp)}
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  View
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openReviewModal("edit", emp)}
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                  Edit
                                </Button>
                              </div>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => openReviewModal("create", emp)}
                              >
                                <ClipboardPlus className="h-3.5 w-3.5" />
                                Create Review
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile Card List */}
                <div className="divide-y divide-slate-100 md:hidden">
                  {filteredEmployees.map((emp) => (
                    <div key={emp.id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900">
                            {emp.full_name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {emp.designation} · {emp.department}
                          </p>
                        </div>
                        <StatusBadge
                          completed={emp.review_status === "completed"}
                        />
                      </div>

                      {emp.review && (
                        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 tabular-nums">
                          <span>
                            Quality: <strong>{emp.review.output_quality}</strong>{" "}
                            · Attendance: <strong>{emp.review.attendance}</strong>{" "}
                            · Teamwork: <strong>{emp.review.teamwork}</strong>
                          </span>
                          <span className="font-semibold text-[#0f2744]">
                            {emp.review.overall_average.toFixed(1)}/5
                          </span>
                        </div>
                      )}

                      <div className="flex gap-2">
                        {emp.review ? (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="flex-1"
                              onClick={() => openReviewModal("view", emp)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View Review
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              className="flex-1"
                              onClick={() => openReviewModal("edit", emp)}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit Review
                            </Button>
                          </>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            className="w-full"
                            onClick={() => openReviewModal("create", emp)}
                          >
                            <ClipboardPlus className="h-3.5 w-3.5" />
                            Create Review
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {data && (
        <ReviewFormDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          mode={dialogMode}
          onSwitchMode={setDialogMode}
          month={month}
          employees={data.employees}
          selectedEmployee={activeEmployee}
          existingReview={activeEmployee?.review ?? null}
          onSuccess={() => loadDashboard(month)}
        />
      )}
    </div>
  );
}
