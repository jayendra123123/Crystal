export type UserRole = "manager" | "employee";

export interface ProfileRow {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  department: string;
  designation: string;
  manager_id: string | null;
  created_at: string;
}

export interface PerformanceReviewRow {
  id: string;
  employee_id: string;
  manager_id: string;
  review_month: string; // Normalized YYYY-MM-01
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  created_at: string;
  updated_at: string;
}

export interface AiActionPlanItem {
  action: string;
  suggested_frequency: string;
  expected_outcome: string;
}

export interface AiInsightRow {
  id: string;
  review_id: string;
  summary: string;
  strengths: string[];
  improvement_areas: string[];
  action_plan: AiActionPlanItem[];
  next_month_goal: string;
  input_hash: string;
  generated_at: string;
}
