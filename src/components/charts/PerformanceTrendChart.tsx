"use client";

import * as React from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { cn } from "@/lib/utils";
import type { EmployeeDashboardData } from "@/types/api";

interface PerformanceTrendChartProps {
  series: EmployeeDashboardData["chartSeries"];
}

type SeriesKey = "overall" | "output_quality" | "attendance" | "teamwork";

const SERIES_CONFIG: Array<{
  key: SeriesKey;
  label: string;
  color: string;
}> = [
  { key: "overall", label: "Overall Avg", color: "#0f2744" },
  { key: "output_quality", label: "Output Quality", color: "#059669" },
  { key: "attendance", label: "Attendance", color: "#2563eb" },
  { key: "teamwork", label: "Teamwork", color: "#d97706" },
];

export function PerformanceTrendChart({ series }: PerformanceTrendChartProps) {
  const [visibleKeys, setVisibleKeys] = React.useState<Record<SeriesKey, boolean>>({
    overall: true,
    output_quality: true,
    attendance: true,
    teamwork: true,
  });

  const toggleSeries = (key: SeriesKey) => {
    setVisibleKeys((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      const anyVisible = Object.values(next).some(Boolean);
      return anyVisible ? next : prev;
    });
  };

  if (series.length === 0) {
    return (
      <EmptyState
        icon={<TrendingUp className="h-5 w-5" />}
        title="No performance trend yet"
        description="Your monthly performance chart will appear once your manager submits your first review."
      />
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Historical Performance Trend</CardTitle>
            <CardDescription>
              {series.length === 1
                ? "Showing your first recorded monthly baseline (additional months will plot your trend)."
                : `Monthly scores across ${series.length} recorded review periods.`}
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SERIES_CONFIG.map((item) => {
              const active = visibleKeys[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleSeries(item.key)}
                  aria-pressed={active}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                    active
                      ? "border-slate-300 bg-white text-slate-800 shadow-2xs"
                      : "border-slate-200 bg-slate-50 text-slate-400"
                  )}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: active ? item.color : "#cbd5e1",
                    }}
                  />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={series}
              margin={{ top: 12, right: 16, left: -12, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: "#64748b" }}
                axisLine={{ stroke: "#cbd5e1" }}
                tickLine={false}
              />
              <YAxis
                domain={[1, 5]}
                ticks={[1, 2, 3, 4, 5]}
                tick={{ fontSize: 12, fill: "#64748b" }}
                axisLine={{ stroke: "#cbd5e1" }}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
              {SERIES_CONFIG.map((item) =>
                visibleKeys[item.key] ? (
                  <Line
                    key={item.key}
                    type="monotone"
                    dataKey={item.key}
                    name={item.label}
                    stroke={item.color}
                    strokeWidth={item.key === "overall" ? 2.5 : 2}
                    dot={{ r: series.length === 1 ? 6 : 4, strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                    isAnimationActive={false}
                  />
                ) : null
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
