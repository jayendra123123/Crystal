import { Calendar, Clock, MessageSquareQuote } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { formatMonthLabel } from "@/lib/utils/dates";
import type { ReviewDTO } from "@/types/api";

interface ReviewTimelineProps {
  reviews: ReviewDTO[];
}

/**
 * Displays a chronological reverse-sorted timeline preserving verbatim
 * historical manager feedback and recorded ratings.
 */
export function ReviewTimeline({ reviews }: ReviewTimelineProps) {
  if (reviews.length === 0) {
    return (
      <EmptyState
        icon={<Clock className="h-5 w-5" />}
        title="No monthly reviews yet"
        description="Once your manager submits a monthly performance check-in, your score history and feedback will appear here chronologically."
      />
    );
  }

  return (
    <div className="relative space-y-5 pl-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
      {reviews.map((review, index) => (
        <div key={review.id} className="relative">
          <span
            aria-hidden="true"
            className={`absolute -left-[22px] top-5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white shadow-xs ${
              index === 0 ? "bg-[#0f2744]" : "bg-slate-400"
            }`}
          />

          <Card className="transition-shadow hover:shadow-sm">
            <CardContent className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#0f2744]" />
                  <h3 className="text-base font-semibold text-slate-900">
                    {formatMonthLabel(review.review_month)}
                  </h3>
                  {index === 0 && (
                    <Badge variant="default" className="text-[11px]">
                      Latest
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant="success" className="tabular-nums">
                    Overall Avg: {review.overall_average.toFixed(2)} / 5
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Output Quality
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                    {review.output_quality}
                    <span className="text-xs font-normal text-slate-400">
                      {" "}
                      / 5
                    </span>
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Attendance
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                    {review.attendance}
                    <span className="text-xs font-normal text-slate-400">
                      {" "}
                      / 5
                    </span>
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Teamwork
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                    {review.teamwork}
                    <span className="text-xs font-normal text-slate-400">
                      {" "}
                      / 5
                    </span>
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <MessageSquareQuote className="h-3.5 w-3.5 text-[#0f2744]" />
                  <span>Manager Feedback</span>
                </div>
                <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
                  {review.comment}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>
                  Submitted:{" "}
                  {new Date(review.created_at).toLocaleString("en-US", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
                {review.updated_at !== review.created_at && (
                  <span>
                    Updated:{" "}
                    {new Date(review.updated_at).toLocaleString("en-US", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      ))}
    </div>
  );
}
