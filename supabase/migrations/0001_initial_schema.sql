-- Crystal People (Lite) — Initial Schema Migration
-- Tables: profiles, performance_reviews, ai_insights

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles table linked 1:1 with auth.users
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (length(trim(full_name)) > 0),
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('manager', 'employee')),
  department TEXT NOT NULL CHECK (length(trim(department)) > 0),
  designation TEXT NOT NULL CHECK (length(trim(designation)) > 0),
  manager_id UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_profiles_not_self_manager CHECK (manager_id IS NULL OR manager_id <> id)
);

-- 2. Monthly performance reviews (strictly one row per employee per calendar month)
CREATE TABLE IF NOT EXISTS public.performance_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  manager_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  review_month DATE NOT NULL CHECK (EXTRACT(DAY FROM review_month) = 1),
  output_quality SMALLINT NOT NULL CHECK (output_quality BETWEEN 1 AND 5),
  attendance SMALLINT NOT NULL CHECK (attendance BETWEEN 1 AND 5),
  teamwork SMALLINT NOT NULL CHECK (teamwork BETWEEN 1 AND 5),
  comment TEXT NOT NULL CHECK (length(trim(comment)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_employee_review_month UNIQUE (employee_id, review_month)
);

-- 3. AI Performance Coach insights cached per review and invalidated via input_hash
CREATE TABLE IF NOT EXISTS public.ai_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id UUID NOT NULL UNIQUE REFERENCES public.performance_reviews(id) ON DELETE CASCADE,
  summary TEXT NOT NULL CHECK (length(trim(summary)) > 0),
  strengths JSONB NOT NULL,
  improvement_areas JSONB NOT NULL,
  action_plan JSONB NOT NULL,
  next_month_goal TEXT NOT NULL CHECK (length(trim(next_month_goal)) > 0),
  input_hash TEXT NOT NULL CHECK (length(trim(input_hash)) > 0),
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_profiles_manager_id
  ON public.profiles (manager_id);

CREATE INDEX IF NOT EXISTS idx_profiles_role_department
  ON public.profiles (role, department);

CREATE INDEX IF NOT EXISTS idx_reviews_employee_month_desc
  ON public.performance_reviews (employee_id, review_month DESC);

CREATE INDEX IF NOT EXISTS idx_reviews_manager_month_desc
  ON public.performance_reviews (manager_id, review_month DESC);

CREATE INDEX IF NOT EXISTS idx_reviews_month
  ON public.performance_reviews (review_month);

-- Trigger to keep updated_at accurate on review updates
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_performance_reviews_updated_at ON public.performance_reviews;
CREATE TRIGGER trg_performance_reviews_updated_at
  BEFORE UPDATE ON public.performance_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
