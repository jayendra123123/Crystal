-- Crystal People (Lite) — Composite Performance Indexes
-- Accelerates manager directory lookups, monthly review joins, and employee timeline/insight queries.

CREATE INDEX IF NOT EXISTS idx_profiles_manager_role_name
  ON public.profiles (manager_id, role, full_name)
  INCLUDE (email, department, designation);

CREATE INDEX IF NOT EXISTS idx_reviews_manager_month_employee
  ON public.performance_reviews (manager_id, review_month DESC, employee_id)
  INCLUDE (output_quality, attendance, teamwork, comment, created_at, updated_at);

CREATE INDEX IF NOT EXISTS idx_ai_insights_review_id
  ON public.ai_insights (review_id)
  INCLUDE (summary, strengths, improvement_areas, action_plan, next_month_goal, input_hash, generated_at);
