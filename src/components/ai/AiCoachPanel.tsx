"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Lightbulb,
  RefreshCw,
  Sparkles,
  Target,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useEmployeeData } from "@/components/providers/EmployeeDataProvider";
import { formatMonthLabel } from "@/lib/utils/dates";
import type { AiCoachPayload } from "@/types/api";

interface AiCoachPanelProps {
  reviewId: string | null;
  reviewMonth?: string | null;
  initialInsight?: AiCoachPayload | null;
}

/**
 * Personalized AI Performance Coach panel. Reads preloaded/cached insights from
 * EmployeeDataProvider when available, surfaces stale-cache alerts, and handles Groq errors gracefully.
 */
export function AiCoachPanel({
  reviewId,
  reviewMonth,
  initialInsight,
}: AiCoachPanelProps) {
  const employeeCtx = useEmployeeData();
  const contextHasEntry =
    Boolean(reviewId) &&
    Boolean(employeeCtx) &&
    Object.prototype.hasOwnProperty.call(
      employeeCtx!.insightsByReviewId,
      reviewId!
    );

  const resolvedInitial = contextHasEntry
    ? employeeCtx!.insightsByReviewId[reviewId!]
    : initialInsight;

  const hasInitial = resolvedInitial !== undefined;
  const [insight, setInsight] = React.useState<AiCoachPayload | null>(
    resolvedInitial ?? null
  );
  const [loadingCache, setLoadingCache] = React.useState(
    Boolean(reviewId) && !hasInitial
  );
  const [generating, setGenerating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!reviewId || hasInitial) return;

    let cancelled = false;
    fetch(`/api/ai/insights/${encodeURIComponent(reviewId)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(json.error?.message ?? "Failed to load AI coaching status.");
          setInsight(null);
          return;
        }
        const loaded = (json.data as AiCoachPayload | null) ?? null;
        setError(null);
        setInsight(loaded);
        employeeCtx?.setInsightForReview(reviewId, loaded);
      })
      .catch(() => {
        if (!cancelled) {
          setError("Network error while checking cached AI coaching insights.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingCache(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reviewId, hasInitial, employeeCtx]);

  const handleGenerate = async (forceRefresh = false) => {
    if (!reviewId) return;
    setGenerating(true);
    setError(null);

    try {
      const res = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId, forceRefresh }),
      });
      const json = await res.json();
      if (!res.ok || json.error || !json.data) {
        const msg =
          json.error?.message ??
          "AI Performance Coach is currently unavailable. Please retry.";
        setError(msg);
        toast.error(msg);
        return;
      }
      setInsight(json.data);
      employeeCtx?.setInsightForReview(reviewId, json.data);
      toast.success(
        json.data.cached
          ? "Loaded saved AI coaching insights."
          : "Generated personalized AI coaching insights."
      );
    } catch {
      const msg = "Network error while contacting AI Performance Coach.";
      setError(msg);
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  if (!reviewId) {
    return (
      <Card className="border-violet-200/70 bg-violet-50/20">
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <CardTitle>AI Performance Coach</CardTitle>
              <CardDescription>
                Available once you have at least one monthly review.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-600">
            Your personalized coaching plan will unlock automatically after your
            manager submits your first monthly performance review.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-violet-200/80 bg-white">
      <CardHeader className="border-b border-violet-100/80 bg-violet-50/30 pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-600 text-white shadow-xs">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>AI Performance Coach</CardTitle>
                <Badge variant="violet">AI-Suggested Coaching</Badge>
              </div>
              <CardDescription className="mt-0.5">
                Actionable development insights grounded strictly in your{" "}
                {reviewMonth ? formatMonthLabel(reviewMonth) : "selected"}{" "}
                review and prior history.
              </CardDescription>
            </div>
          </div>

          <Button
            type="button"
            variant={insight && !insight.isStale ? "outline" : "violet"}
            size="sm"
            onClick={() => handleGenerate(Boolean(insight))}
            disabled={generating || loadingCache}
          >
            {generating ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                Generating...
              </>
            ) : insight ? (
              <>
                <RefreshCw className="h-3.5 w-3.5" />
                {insight.isStale ? "Regenerate Insights" : "Refresh Insights"}
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Generate AI Insights
              </>
            )}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-5 space-y-5">
        {insight?.isStale && !generating && (
          <div className="flex flex-col gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 sm:flex-row sm:items-center sm:justify-between">
            <span>
              Your manager updated this review after these coaching notes were
              generated. Regenerate to reflect the latest feedback.
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleGenerate(true)}
              className="shrink-0 border-amber-300 bg-white text-amber-800 hover:bg-amber-100"
            >
              Regenerate now
            </Button>
          </div>
        )}

        {(loadingCache || generating) && (
          <div className="space-y-4">
            <Skeleton className="h-16 w-full" />
            <div className="grid gap-4 md:grid-cols-2">
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-28 w-full" />
            </div>
            <Skeleton className="h-32 w-full" />
          </div>
        )}

        {error && !generating && !loadingCache && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50/60 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <div>
                <p className="text-sm font-semibold text-red-900">
                  Could not generate AI insights
                </p>
                <p className="mt-0.5 text-xs text-red-700">{error}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleGenerate(Boolean(insight))}
              className="shrink-0 border-red-200 bg-white text-red-700 hover:bg-red-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </div>
        )}

        {!loadingCache && !generating && !error && !insight && (
          <div className="rounded-xl border border-dashed border-violet-200 bg-violet-50/20 px-6 py-8 text-center">
            <Sparkles className="mx-auto mb-2.5 h-6 w-6 text-violet-600" />
            <p className="text-sm font-semibold text-slate-900">
              Turn your feedback into a concrete plan
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
              Click <strong>Generate AI Insights</strong> to summarize your
              strengths, focus areas, and a practical action plan based on your
              actual ratings and manager comments.
            </p>
          </div>
        )}

        {!loadingCache && !generating && insight && (
          <div className="space-y-5">
            {/* Summary */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Coaching Summary
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                {insight.summary}
              </p>
            </div>

            {/* Strengths & Improvement Areas */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/30 p-4">
                <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Key Strengths
                </div>
                <ul className="space-y-2 text-sm text-slate-700">
                  {insight.strengths.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-amber-200/80 bg-amber-50/30 p-4">
                <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-amber-900">
                  <Lightbulb className="h-4 w-4 text-amber-600" />
                  Areas for Growth
                </div>
                <ul className="space-y-2 text-sm text-slate-700">
                  {insight.improvement_areas.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Action Plan */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Compass className="h-4 w-4 text-violet-600" />
                Actionable Development Plan
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {insight.action_plan.map((plan, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-white p-4 space-y-2"
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      {plan.action}
                    </p>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <Badge variant="violet">{plan.suggested_frequency}</Badge>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600">
                      <span className="font-medium text-slate-700">
                        Expected outcome:
                      </span>{" "}
                      {plan.expected_outcome}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Next Month Goal */}
            <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-800">
                <Target className="h-4 w-4 text-violet-600" />
                Next Month Goal
              </div>
              <p className="mt-1.5 text-sm font-medium text-slate-900">
                {insight.next_month_goal}
              </p>
            </div>

            <p className="text-[11px] text-slate-400">
              AI-generated suggestion created{" "}
              {new Date(insight.generated_at).toLocaleString("en-US", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
              . Original manager scores and feedback remain unchanged.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
