"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  MessageSquareQuote,
  TrendingUp,
  Users,
} from "lucide-react";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { ErrorState } from "@/components/dashboard/ErrorState";
import { PerformanceTrendChart } from "@/components/charts/PerformanceTrendChart";
import { AiCoachPanel } from "@/components/ai/AiCoachPanel";
import { useEmployeeData } from "@/components/providers/EmployeeDataProvider";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMonthLabel } from "@/lib/utils/dates";

export function EmployeeDashboardClient() {
  const ctx = useEmployeeData();
  if (!ctx) return null;

  const { dashboard: data, error, refreshDashboard } = ctx;

  if (error) {
    return (
      <ErrorState
        title="Unable to load performance dashboard"
        message={error}
        onRetry={() => void refreshDashboard()}
      />
    );
  }

  const { profile, latestReview, deltas, chartSeries, timeline } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {profile.full_name}
            </h1>
            <Badge variant="neutral">{profile.department}</Badge>
          </div>
          <p className="mt-0.5 text-sm text-slate-500">
            {profile.designation}
            {latestReview
              ? ` · Latest review: ${formatMonthLabel(latestReview.review_month)}`
              : " · Awaiting first monthly review"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/employee/timeline">
              <Clock className="h-4 w-4" />
              Full Timeline
            </Link>
          </Button>
          <Button asChild variant="violet" size="sm">
            <Link href="/employee/insights">
              AI Coach
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      {!latestReview ? (
        <EmptyState
          icon={<Calendar className="h-5 w-5" />}
          title="No monthly reviews recorded yet"
          description="Your Output Quality, Attendance, Teamwork ratings, and trend chart will appear here once your manager submits your first monthly check-in."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            title="Output Quality"
            value={`${latestReview.output_quality} / 5`}
            delta={deltas.output_quality}
            icon={<Award className="h-5 w-5" />}
            accent="navy"
          />
          <KpiCard
            title="Attendance"
            value={`${latestReview.attendance} / 5`}
            delta={deltas.attendance}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="emerald"
          />
          <KpiCard
            title="Teamwork"
            value={`${latestReview.teamwork} / 5`}
            delta={deltas.teamwork}
            icon={<Users className="h-5 w-5" />}
            accent="amber"
          />
          <KpiCard
            title="Overall Average"
            value={`${latestReview.overall_average.toFixed(2)} / 5`}
            delta={deltas.overall}
            icon={<TrendingUp className="h-5 w-5" />}
            accent="navy"
          />
        </div>
      )}

      {/* Historical Line Chart */}
      <PerformanceTrendChart series={chartSeries} />

      {/* Latest Manager Feedback */}
      {latestReview && (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquareQuote className="h-4 w-4 text-[#0f2744]" />
                <CardTitle>Latest Manager Feedback</CardTitle>
              </div>
              <span className="text-xs text-slate-500">
                {formatMonthLabel(latestReview.review_month)} · Submitted{" "}
                {new Date(latestReview.created_at).toLocaleDateString("en-US", {
                  dateStyle: "medium",
                })}
              </span>
            </div>
            <CardDescription>
              Direct feedback preserved verbatim from your manager review.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <blockquote className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
              {latestReview.comment}
            </blockquote>
          </CardContent>
        </Card>
      )}

      {/* AI Performance Coach */}
      <AiCoachPanel
        key={latestReview?.id ?? "none"}
        reviewId={latestReview?.id ?? null}
        reviewMonth={latestReview?.review_month ?? null}
      />

      {/* Timeline Preview */}
      {timeline.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Monthly History</CardTitle>
              <CardDescription>
                {timeline.length}{" "}
                {timeline.length === 1 ? "review" : "reviews"} recorded
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/employee/timeline">
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100">
            {timeline.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    {formatMonthLabel(item.review_month)}
                  </p>
                  <p className="truncate text-xs text-slate-500 max-w-xl">
                    {item.comment}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 text-xs tabular-nums">
                  <Badge variant="neutral">Q {item.output_quality}</Badge>
                  <Badge variant="neutral">A {item.attendance}</Badge>
                  <Badge variant="neutral">T {item.teamwork}</Badge>
                  <Badge variant="default">
                    Avg {item.overall_average.toFixed(1)}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
