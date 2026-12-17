import * as React from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  delta?: number | null;
  deltaLabel?: string;
  icon?: React.ReactNode;
  accent?: "navy" | "emerald" | "amber" | "violet";
}

const ACCENT_MAP: Record<NonNullable<KpiCardProps["accent"]>, string> = {
  navy: "bg-[#0f2744]/10 text-[#0f2744]",
  emerald: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  violet: "bg-violet-50 text-violet-700",
};

/**
 * Reusable metric card supporting optional month-over-month delta indicators.
 */
export function KpiCard({
  title,
  value,
  subtitle,
  delta,
  deltaLabel = "vs last month",
  icon,
  accent = "navy",
}: KpiCardProps) {
  return (
    <Card className="transition-shadow hover:shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              {title}
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              {value}
            </p>
          </div>
          {icon && (
            <div
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                ACCENT_MAP[accent]
              )}
            >
              {icon}
            </div>
          )}
        </div>

        {(subtitle || delta !== undefined) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            {delta !== undefined && delta !== null && (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-medium tabular-nums",
                  delta > 0 && "bg-emerald-50 text-emerald-700",
                  delta < 0 && "bg-amber-50 text-amber-700",
                  delta === 0 && "bg-slate-100 text-slate-600"
                )}
              >
                {delta > 0 && <ArrowUpRight className="h-3.5 w-3.5" />}
                {delta < 0 && <ArrowDownRight className="h-3.5 w-3.5" />}
                {delta === 0 && <Minus className="h-3 w-3" />}
                {delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)}
              </span>
            )}
            {delta === null && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-500">
                No prior month
              </span>
            )}
            {subtitle && <span className="text-slate-500">{subtitle}</span>}
            {delta !== undefined && delta !== null && !subtitle && (
              <span className="text-slate-400">{deltaLabel}</span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function KpiCardSkeleton() {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-2.5 flex-1">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-8 w-16" />
          </div>
          <Skeleton className="h-10 w-10 rounded-lg" />
        </div>
        <Skeleton className="mt-3 h-4 w-32" />
      </CardContent>
    </Card>
  );
}
