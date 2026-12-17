"use client";

import * as React from "react";
import { toast } from "sonner";
import { Calendar, CheckCircle2, Edit3, Loader2, User } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { RatingSelector } from "@/components/reviews/RatingSelector";
import {
  createReviewSchema,
  updateReviewSchema,
} from "@/lib/validations/review";
import { formatMonthLabel, getRecentMonths, toYearMonth } from "@/lib/utils/dates";
import { calculateOverallAverage } from "@/lib/utils/metrics";
import type { EmployeeDirectoryItem, ReviewDTO } from "@/types/api";

export type ReviewDialogMode = "create" | "edit" | "view";

interface ReviewFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: ReviewDialogMode;
  onSwitchMode?: (nextMode: ReviewDialogMode) => void;
  month: string;
  employees: EmployeeDirectoryItem[];
  selectedEmployee?: EmployeeDirectoryItem | null;
  existingReview?: ReviewDTO | null;
  onSuccess: () => void;
}

export function ReviewFormDialog(props: ReviewFormDialogProps) {
  const formKey = `${props.open}-${props.mode}-${props.existingReview?.id ?? props.selectedEmployee?.id ?? "new"}-${props.month}`;
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-w-2xl">
        {props.open && <ReviewFormInner key={formKey} {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function ReviewFormInner({
  onOpenChange,
  mode,
  onSwitchMode,
  month,
  employees,
  selectedEmployee,
  existingReview,
  onSuccess,
}: ReviewFormDialogProps) {
  const initialEmployeeId = existingReview
    ? existingReview.employee_id
    : (selectedEmployee?.id ??
      employees.find((e) => e.review_status === "pending")?.id ??
      employees[0]?.id ??
      "");
  const initialMonth = existingReview
    ? toYearMonth(existingReview.review_month)
    : month;

  const [employeeId, setEmployeeId] = React.useState<string>(initialEmployeeId);
  const [reviewMonth, setReviewMonth] = React.useState<string>(initialMonth);
  const [outputQuality, setOutputQuality] = React.useState<number>(
    existingReview?.output_quality ?? 4
  );
  const [attendance, setAttendance] = React.useState<number>(
    existingReview?.attendance ?? 4
  );
  const [teamwork, setTeamwork] = React.useState<number>(
    existingReview?.teamwork ?? 4
  );
  const [comment, setComment] = React.useState<string>(
    existingReview?.comment ?? ""
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);

  const activeEmployee = employees.find((e) => e.id === employeeId) ?? selectedEmployee;
  const isReadOnly = mode === "view";
  const averagePreview = calculateOverallAverage({
    output_quality: outputQuality,
    attendance,
    teamwork,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;

    setFieldErrors({});
    setFormError(null);

    if (mode === "create") {
      const validation = createReviewSchema.safeParse({
        employee_id: employeeId,
        review_month: reviewMonth,
        output_quality: outputQuality,
        attendance,
        teamwork,
        comment,
      });

      if (!validation.success) {
        const flat = validation.error.flatten().fieldErrors;
        const nextErrors: Record<string, string> = {};
        for (const [k, v] of Object.entries(flat)) {
          if (v && v[0]) nextErrors[k] = v[0];
        }
        setFieldErrors(nextErrors);
        return;
      }

      setSubmitting(true);
      try {
        const res = await fetch("/api/reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            employee_id: employeeId,
            review_month: reviewMonth,
            output_quality: outputQuality,
            attendance,
            teamwork,
            comment: comment.trim(),
          }),
        });
        const json = await res.json();
        if (!res.ok || json.error) {
          const msg = json.error?.message ?? "Failed to submit review.";
          setFormError(msg);
          toast.error(msg);
          return;
        }
        toast.success(
          `Monthly review submitted for ${activeEmployee?.full_name ?? "employee"}.`
        );
        onOpenChange(false);
        onSuccess();
      } catch {
        setFormError("Network error while submitting review.");
        toast.error("Network error while submitting review.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === "edit" && existingReview) {
      const validation = updateReviewSchema.safeParse({
        output_quality: outputQuality,
        attendance,
        teamwork,
        comment,
      });

      if (!validation.success) {
        const flat = validation.error.flatten().fieldErrors;
        const nextErrors: Record<string, string> = {};
        for (const [k, v] of Object.entries(flat)) {
          if (v && v[0]) nextErrors[k] = v[0];
        }
        setFieldErrors(nextErrors);
        return;
      }

      setSubmitting(true);
      try {
        const res = await fetch(`/api/reviews/${existingReview.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            output_quality: outputQuality,
            attendance,
            teamwork,
            comment: comment.trim(),
          }),
        });
        const json = await res.json();
        if (!res.ok || json.error) {
          const msg = json.error?.message ?? "Failed to update review.";
          setFormError(msg);
          toast.error(msg);
          return;
        }
        toast.success("Monthly review updated successfully.");
        onOpenChange(false);
        onSuccess();
      } catch {
        setFormError("Network error while updating review.");
        toast.error("Network error while updating review.");
      } finally {
        setSubmitting(false);
      }
    }
  };

  const titleMap: Record<ReviewDialogMode, string> = {
    create: "Submit Monthly Performance Review",
    edit: "Edit Monthly Performance Review",
    view: "Monthly Performance Review",
  };

  return (
    <>
      <DialogHeader>
          <div className="flex items-center justify-between pr-6">
            <DialogTitle>{titleMap[mode]}</DialogTitle>
            <Badge variant="default" className="tabular-nums">
              Avg: {averagePreview.toFixed(2)} / 5
            </Badge>
          </div>
          <DialogDescription>
            {mode === "view"
              ? "Recorded monthly performance ratings and feedback."
              : "Rate Output Quality, Attendance, and Teamwork from 1 to 5 and provide constructive written feedback."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-2 space-y-5" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="review-employee">Employee</Label>
              {mode === "create" && !selectedEmployee ? (
                <Select
                  value={employeeId}
                  onValueChange={setEmployeeId}
                  disabled={submitting}
                >
                  <SelectTrigger id="review-employee">
                    <SelectValue placeholder="Select employee" />
                  </SelectTrigger>
                  <SelectContent>
                    {employees.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.full_name} ({emp.department})
                        {emp.review_status === "completed" ? " — Reviewed" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800">
                  <User className="h-4 w-4 text-slate-500 shrink-0" />
                  <span className="truncate">
                    {activeEmployee?.full_name ?? "Selected employee"}
                  </span>
                </div>
              )}
              {fieldErrors.employee_id && (
                <p role="alert" className="text-xs text-red-600">
                  {fieldErrors.employee_id}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="review-month">Review Month</Label>
              {mode === "create" && !selectedEmployee ? (
                <Select
                  value={reviewMonth}
                  onValueChange={setReviewMonth}
                  disabled={submitting}
                >
                  <SelectTrigger id="review-month">
                    <SelectValue placeholder="Select month" />
                  </SelectTrigger>
                  <SelectContent>
                    {getRecentMonths(12).map((m) => (
                      <SelectItem key={m} value={m}>
                        {formatMonthLabel(m)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800">
                  <Calendar className="h-4 w-4 text-slate-500 shrink-0" />
                  <span>{formatMonthLabel(reviewMonth)}</span>
                </div>
              )}
              {fieldErrors.review_month && (
                <p role="alert" className="text-xs text-red-600">
                  {fieldErrors.review_month}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
            <RatingSelector
              id="output-quality"
              label="Output Quality"
              value={outputQuality}
              onChange={setOutputQuality}
              disabled={isReadOnly || submitting}
              error={fieldErrors.output_quality}
            />
            <RatingSelector
              id="attendance"
              label="Attendance"
              value={attendance}
              onChange={setAttendance}
              disabled={isReadOnly || submitting}
              error={fieldErrors.attendance}
            />
            <RatingSelector
              id="teamwork"
              label="Teamwork"
              value={teamwork}
              onChange={setTeamwork}
              disabled={isReadOnly || submitting}
              error={fieldErrors.teamwork}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="manager-comment">Written Manager Comment</Label>
              <span className="text-xs text-slate-400 tabular-nums">
                {comment.trim().length} / 2000
              </span>
            </div>
            <Textarea
              id="manager-comment"
              placeholder="Summarize observable achievements, reliability, collaboration, and specific next-step focus areas..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              disabled={isReadOnly || submitting}
              rows={4}
              maxLength={2000}
              required
            />
            {fieldErrors.comment && (
              <p role="alert" className="text-xs text-red-600">
                {fieldErrors.comment}
              </p>
            )}
          </div>

          {existingReview && (
            <p className="text-xs text-slate-400">
              Submitted{" "}
              {new Date(existingReview.created_at).toLocaleString("en-US", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
              {existingReview.updated_at !== existingReview.created_at &&
                ` · Updated ${new Date(existingReview.updated_at).toLocaleString(
                  "en-US",
                  { dateStyle: "medium", timeStyle: "short" }
                )}`}
            </p>
          )}

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
            >
              {formError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              {isReadOnly ? "Close" : "Cancel"}
            </Button>
            {isReadOnly && onSwitchMode && (
              <Button type="button" onClick={() => onSwitchMode("edit")}>
                <Edit3 className="h-4 w-4" />
                Edit Review
              </Button>
            )}
            {!isReadOnly && (
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    {mode === "edit" ? "Save Changes" : "Submit Review"}
                  </>
                )}
              </Button>
            )}
          </div>
        </form>
      </>
  );
}
