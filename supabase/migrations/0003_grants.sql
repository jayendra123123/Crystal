-- Crystal People (Lite) — Explicit Table Grants for authenticated and service_role
GRANT USAGE ON SCHEMA public TO authenticated, service_role;

GRANT ALL ON TABLE public.profiles, public.performance_reviews, public.ai_insights
  TO service_role;

GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.performance_reviews TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.ai_insights TO authenticated;
