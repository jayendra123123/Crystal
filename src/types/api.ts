import type { AiActionPlanItem, ProfileRow } from "./database";

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiResponse<T> {
  data: T | null;
  error: ApiErrorPayload | null;
}

export interface ReviewDTO {
  id: string;
  employee_id: string;
  manager_id: string;
  review_month: string; // YYYY-MM-01
  output_quality: number;
  attendance: number;
  teamwork: number;
  overall_average: number;
  comment: string;
  created_at: string;
  updated_at: string;
}

export interface EmployeeDirectoryItem extends ProfileRow {
  review_status: "completed" | "pending";
  review: ReviewDTO | null;
}

export interface ManagerDashboardData {
  month: string; // YYYY-MM
  totalEmployees: number;
  completedReviews: number;
  pendingReviews: number;
  completionPercentage: number;
  departments: string[];
  employees: EmployeeDirectoryItem[];
}

export interface EmployeeDashboardData {
  profile: ProfileRow;
  latestReview: ReviewDTO | null;
  previousReview: ReviewDTO | null;
  deltas: {
    output_quality: number | null;
    attendance: number | null;
    teamwork: number | null;
    overall: number | null;
  };
  chartSeries: Array<{
    month: string;
    label: string;
    output_quality: number;
    attendance: number;
    teamwork: number;
    overall: number;
  }>;
  timeline: ReviewDTO[];
}

export interface AiCoachPayload {
  id: string;
  review_id: string;
  summary: string;
  strengths: string[];
  improvement_areas: string[];
  action_plan: AiActionPlanItem[];
  next_month_goal: string;
  input_hash: string;
  generated_at: string;
  isStale: boolean;
  cached: boolean;
}
