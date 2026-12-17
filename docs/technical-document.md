# Crystal People (Lite) — One-Page Technical Document

## 1. Problem Statement
Crystal Group manages a 20-person team using ad-hoc monthly check-ins where scores and feedback are fragmented across spreadsheets/chats. Managers lack completion visibility and duplicate-prevention guardrails, while employees struggle to see multi-month progression or translate brief ratings into concrete growth steps.

## 2. Solution Overview
**Crystal People** (*Meaningful feedback. Continuous growth.*) is a role-isolated HR SaaS application with two tailored portals:
- **Manager Portal**: Live completion KPIs, month/department/status filtering, accessible 1–5 rating controls (*Output Quality*, *Attendance*, *Teamwork*), mandatory written feedback, and review editing without duplicates.
- **Employee Portal**: Personalized scorecards with deterministic month-over-month deltas, interactive historical Recharts line chart, newest-first verbatim feedback timeline, and an **AI Performance Coach** powered by Groq.

## 3. Technology Stack
- **Frontend**: Next.js 16 (App Router), React 19, TypeScript (`strict`), Tailwind CSS v4, shadcn/ui (Radix), Recharts, Framer Motion, Lucide React.
- **Backend & Validation**: Next.js Route Handlers (`/api/*`), Zod, server-side Supabase Auth guards.
- **Database & Auth**: Supabase PostgreSQL with Row Level Security (RLS) and Supabase Auth (`@supabase/ssr`).
- **AI & Hosting**: Groq Free-Tier API (`openai/gpt-oss-20b`, configurable via `GROQ_MODEL`), Vercel, GitHub.

## 4. Architecture Diagram
```text
Browser (Manager / Employee UI)
   │  HTTPS + HTTP-only Supabase Session Cookies
   ▼
Next.js Proxy Guard & App Router (SSR + /api/* Route Handlers)
   ├─► Auth & Role Guard (verifies JWT + profiles.role on server)
   ├─► Zod Validation & Domain Services (deterministic averages/deltas)
   ├─► Supabase PostgreSQL (RLS + UNIQUE(employee_id, review_month))
   └─► Groq API (server-side only; PII-stripped + SHA-256 input_hash cache)
```

## 5. Database Design
- **`profiles`**: `id` (PK → `auth.users`), `full_name`, `email`, `role` (`manager` | `employee`), `department`, `designation`, `manager_id` (FK → `profiles`).
- **`performance_reviews`**: `id` (PK), `employee_id`, `manager_id`, `review_month` (`DATE`, normalized `YYYY-MM-01`), `output_quality`/`attendance`/`teamwork` (`CHECK 1..5`), `comment` (non-empty), `created_at`, `updated_at`, `UNIQUE (employee_id, review_month)`.
- **`ai_insights`**: `id` (PK), `review_id` (unique FK → `performance_reviews`), `summary`, `strengths`, `improvement_areas`, `action_plan`, `next_month_goal`, `input_hash`, `generated_at`.

## 6. AI Integration Workflow
1. Verify employee session & review ownership on server.
2. Fetch selected review + up to 3 prior reviews; compute averages and MoM deltas deterministically in TypeScript.
3. Compute SHA-256 `input_hash`; return cached `ai_insights` if unchanged (automatic invalidation when a manager edits a review).
4. Strip all PII (`full_name`, `email`, IDs, department), isolate `<manager_comment>` as untrusted input, invoke Groq (`temperature: 0.3`, 15s timeout), validate JSON via Zod, and persist. Failures degrade cleanly with retry controls—zero fake fallback output.

## 7. Security Considerations
- **Defense in Depth**: Both Next.js server guards (`401`/`403`) and PostgreSQL RLS (`is_manager_of()`, `auth.uid()`) isolate employee data and restrict managers to assigned direct reports. Client-side `profiles` writes are blocked.
- **Secret Protection**: `GROQ_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` remain server/admin-only and excluded from `NEXT_PUBLIC_*` and Git.

## 8. Current Limitations
- Single-tier manager assignment (`profiles.manager_id`) without skip-level org hierarchies.
- Free-tier Groq rate limits apply under heavy concurrent insight regenerations (mitigated by `input_hash` DB caching).
- Demo accounts use seeded credentials for reviewer convenience; production rollout would add corporate SSO/MFA.
