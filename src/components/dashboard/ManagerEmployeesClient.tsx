"use client";

import * as React from "react";
import { Eye, Mail, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { ErrorState } from "@/components/dashboard/ErrorState";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { formatMonthLabel } from "@/lib/utils/dates";
import type { EmployeeDirectoryItem, ReviewDTO } from "@/types/api";
import type { ProfileRow } from "@/types/database";

export function ManagerEmployeesClient({
  initialData,
}: {
  initialData?: EmployeeDirectoryItem[];
}) {
  const [employees, setEmployees] = React.useState<EmployeeDirectoryItem[]>(
    initialData ?? []
  );
  const [loading, setLoading] = React.useState(!initialData);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [department, setDepartment] = React.useState("all");

  const [detailOpen, setDetailOpen] = React.useState(false);
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [detailError, setDetailError] = React.useState<string | null>(null);
  const [detailData, setDetailData] = React.useState<{
    profile: ProfileRow;
    reviews: ReviewDTO[];
  } | null>(null);

  const fetchEmployees = React.useCallback(async () => {
    const res = await fetch("/api/employees", { cache: "no-store" });
    const json = await res.json();
    if (!res.ok || json.error || !json.data) {
      throw new Error(json.error?.message ?? "Failed to load employees.");
    }
    return json.data as EmployeeDirectoryItem[];
  }, []);

  const loadEmployees = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchEmployees();
      setEmployees(payload);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error while loading employees."
      );
    } finally {
      setLoading(false);
    }
  }, [fetchEmployees]);

  React.useEffect(() => {
    if (initialData) return;
    let cancelled = false;
    fetchEmployees()
      .then((payload) => {
        if (!cancelled) setEmployees(payload);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Network error while loading employees."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchEmployees, initialData]);

  const openEmployeeHistory = async (employeeId: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetailData(null);
    try {
      const res = await fetch(`/api/employees/${employeeId}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok || json.error || !json.data) {
        setDetailError(json.error?.message ?? "Failed to load history.");
        return;
      }
      setDetailData(json.data);
    } catch {
      setDetailError("Network error while loading employee history.");
    } finally {
      setDetailLoading(false);
    }
  };

  const departments = React.useMemo(
    () =>
      Array.from(new Set(employees.map((e) => e.department))).sort((a, b) =>
        a.localeCompare(b)
      ),
    [employees]
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (
        q &&
        !e.full_name.toLowerCase().includes(q) &&
        !e.designation.toLowerCase().includes(q) &&
        !e.email.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (department !== "all" && e.department !== department) return false;
      return true;
    });
  }, [employees, search, department]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Assigned Employees
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Browse your direct reports and inspect individual monthly review histories.
        </p>
      </div>

      {error && !loading ? (
        <ErrorState message={error} onRetry={loadEmployees} />
      ) : (
        <Card>
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle>Team Members ({filtered.length})</CardTitle>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative w-full sm:w-56">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    aria-label="Search employees"
                    placeholder="Search name or role..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select value={department} onValueChange={setDepartment}>
                  <SelectTrigger className="w-full sm:w-48 bg-white">
                    <SelectValue placeholder="All departments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All departments</SelectItem>
                    {departments.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<Users className="h-5 w-5" />}
                  title="No employees found"
                  description="No assigned employees match your current search or department filter."
                />
              </div>
            ) : (
              <>
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Employee</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Department</TableHead>
                        <TableHead>Designation</TableHead>
                        <TableHead>Current Month</TableHead>
                        <TableHead className="text-right">History</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map((emp) => (
                        <TableRow key={emp.id}>
                          <TableCell className="font-medium text-slate-900">
                            {emp.full_name}
                          </TableCell>
                          <TableCell className="text-xs text-slate-500">
                            {emp.email}
                          </TableCell>
                          <TableCell>
                            <Badge variant="neutral">{emp.department}</Badge>
                          </TableCell>
                          <TableCell className="text-slate-600">
                            {emp.designation}
                          </TableCell>
                          <TableCell>
                            <StatusBadge
                              completed={emp.review_status === "completed"}
                            />
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => openEmployeeHistory(emp.id)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View History
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <div className="divide-y divide-slate-100 md:hidden">
                  {filtered.map((emp) => (
                    <div key={emp.id} className="space-y-2.5 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">
                            {emp.full_name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {emp.designation} · {emp.department}
                          </p>
                          <p className="truncate text-[11px] text-slate-400">
                            {emp.email}
                          </p>
                        </div>
                        <StatusBadge
                          completed={emp.review_status === "completed"}
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() => openEmployeeHistory(emp.id)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View History
                      </Button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {detailData?.profile.full_name ?? "Employee History"}
            </DialogTitle>
            <DialogDescription>
              {detailData
                ? `${detailData.profile.designation} · ${detailData.profile.department}`
                : "Loading employee performance history..."}
            </DialogDescription>
          </DialogHeader>

          {detailLoading && (
            <div className="space-y-3 py-4">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          )}

          {detailError && !detailLoading && (
            <ErrorState message={detailError} />
          )}

          {detailData && !detailLoading && (
            <div className="space-y-4 pt-2">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Mail className="h-3.5 w-3.5" />
                <span>{detailData.profile.email}</span>
              </div>

              {detailData.reviews.length === 0 ? (
                <EmptyState
                  title="No reviews recorded yet"
                  description="This employee has not received any monthly performance reviews yet."
                />
              ) : (
                <div className="space-y-3">
                  {detailData.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#0f2744]">
                          {formatMonthLabel(rev.review_month)}
                        </span>
                        <Badge variant="default" className="tabular-nums">
                          Avg {rev.overall_average.toFixed(2)} / 5
                        </Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                        <div className="rounded-md bg-white px-2.5 py-1.5 border border-slate-200">
                          Quality: <strong>{rev.output_quality}/5</strong>
                        </div>
                        <div className="rounded-md bg-white px-2.5 py-1.5 border border-slate-200">
                          Attendance: <strong>{rev.attendance}/5</strong>
                        </div>
                        <div className="rounded-md bg-white px-2.5 py-1.5 border border-slate-200">
                          Teamwork: <strong>{rev.teamwork}/5</strong>
                        </div>
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {rev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
