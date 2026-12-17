-- Crystal People (Lite) — Row Level Security Policies

-- Helper functions executed with definer privileges to avoid recursive RLS lookups on profiles
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_manager_of(target_employee_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles AS emp
    JOIN public.profiles AS mgr ON mgr.id = auth.uid()
    WHERE emp.id = target_employee_id
      AND emp.manager_id = auth.uid()
      AND mgr.role = 'manager'
  );
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;

REVOKE ALL ON FUNCTION public.is_manager_of(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_manager_of(UUID) TO authenticated;

-- Enable RLS across all domain tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_insights ENABLE ROW LEVEL SECURITY;

-- PROFILES POLICIES
-- Users can view their own profile; managers can view employees assigned to them.
-- Client writes/role changes are blocked (profiles are provisioned via service_role).
DROP POLICY IF EXISTS "profiles_select_self_or_assigned" ON public.profiles;
CREATE POLICY "profiles_select_self_or_assigned"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR (manager_id = auth.uid() AND public.current_user_role() = 'manager')
  );

-- PERFORMANCE REVIEWS POLICIES
DROP POLICY IF EXISTS "reviews_select_own_or_assigned_manager" ON public.performance_reviews;
CREATE POLICY "reviews_select_own_or_assigned_manager"
  ON public.performance_reviews
  FOR SELECT
  TO authenticated
  USING (
    employee_id = auth.uid()
    OR (manager_id = auth.uid() AND public.is_manager_of(employee_id))
  );

DROP POLICY IF EXISTS "reviews_insert_assigned_manager" ON public.performance_reviews;
CREATE POLICY "reviews_insert_assigned_manager"
  ON public.performance_reviews
  FOR INSERT
  TO authenticated
  WITH CHECK (
    manager_id = auth.uid()
    AND public.is_manager_of(employee_id)
  );

DROP POLICY IF EXISTS "reviews_update_assigned_manager" ON public.performance_reviews;
CREATE POLICY "reviews_update_assigned_manager"
  ON public.performance_reviews
  FOR UPDATE
  TO authenticated
  USING (
    manager_id = auth.uid()
    AND public.is_manager_of(employee_id)
  )
  WITH CHECK (
    manager_id = auth.uid()
    AND public.is_manager_of(employee_id)
  );

-- AI INSIGHTS POLICIES
-- Only the employee who owns the underlying review can read or save their AI coaching insights.
DROP POLICY IF EXISTS "ai_insights_select_owner" ON public.ai_insights;
CREATE POLICY "ai_insights_select_owner"
  ON public.ai_insights
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.performance_reviews r
      WHERE r.id = review_id
        AND r.employee_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "ai_insights_insert_owner" ON public.ai_insights;
CREATE POLICY "ai_insights_insert_owner"
  ON public.ai_insights
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.performance_reviews r
      WHERE r.id = review_id
        AND r.employee_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "ai_insights_update_owner" ON public.ai_insights;
CREATE POLICY "ai_insights_update_owner"
  ON public.ai_insights
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.performance_reviews r
      WHERE r.id = review_id
        AND r.employee_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.performance_reviews r
      WHERE r.id = review_id
        AND r.employee_id = auth.uid()
    )
  );
