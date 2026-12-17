# Crystal People (Lite)

**Meaningful feedback. Continuous growth.**

Crystal People is an AI-powered monthly employee performance management application built for Crystal Group (20-person team). Managers conduct structured monthly check-ins across *Output Quality*, *Attendance*, and *Teamwork*, while employees track score progression over time and turn feedback into actionable growth plans using the Groq-powered **AI Performance Coach**.

---

## Features

- **Role-Based Authentication & Isolation**: Supabase Auth + PostgreSQL Row Level Security (RLS) separating **Manager** and **Employee** views, with one-click demo access for reviewers.
- **Manager Dashboard**:
  - Live KPI cards (*Total Employees*, *Completed Reviews*, *Pending Reviews*, *Completion %*) computed directly from PostgreSQL.
  - Month selector, name search, department dropdown, and status filters (*All*, *Completed*, *Pending*).
  - Accessible 1–5 rating controls, required written comments, duplicate-month prevention (`UNIQUE(employee_id, review_month)`), and review editing.
- **Employee Dashboard & Timeline**:
  - Latest dimension scores + overall average with deterministic month-over-month deltas.
  - Interactive Recharts historical trend chart handling 0, 1, and multi-month states cleanly.
  - Newest-first chronological timeline preserving verbatim manager feedback and timestamps.
- **AI Performance Coach (Groq Free Tier)**:
  - Server-side integration strips PII, computes trends deterministically, guards against prompt injection, validates structured JSON via Zod, and caches results in Supabase with SHA-256 `input_hash` invalidation when reviews are edited.

---

## Technology Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript (`strict`)
- **Styling & UI**: Tailwind CSS v4, shadcn/ui (Radix), Lucide React, Framer Motion, Sonner
- **Charts & Validation**: Recharts, Zod
- **Database & Auth**: Supabase PostgreSQL, Supabase Auth (`@supabase/ssr`), RLS
- **AI**: Groq API (`GROQ_MODEL`, default `openai/gpt-oss-20b`)
- **Testing**: Vitest (unit & service integration), Playwright (E2E)

---

## Architecture

```text
Browser (Manager / Employee)
  └─► Next.js Proxy & App Router (SSR + /api/* Route Handlers)
        ├─► Supabase Auth & Role Guards (never trusts client userId/role)
        ├─► Supabase PostgreSQL + RLS (profiles, performance_reviews, ai_insights)
        └─► Groq API (server-side only; PII-stripped + input_hash cached)
```

---

## Local Setup Instructions

1. **Clone & install dependencies**:
   ```bash
   git clone <your-github-repo-url>
   cd crystal-people
   npm install --legacy-peer-deps
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_or_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_or_secret_key
   GROQ_API_KEY=your_groq_api_key
   GROQ_MODEL=openai/gpt-oss-20b
   ```

3. **Apply Supabase SQL migrations**:
   In your Supabase Dashboard → **SQL Editor**, run in order:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_policies.sql`
   - `supabase/migrations/0003_grants.sql`

4. **Seed demo data (1 Manager + 20 fictional Employees + review history)**:
   ```bash
   npm run seed
   ```

5. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

---

## Demo Account Credentials (Fictional Users)

All seeded accounts share the demo password `CrystalDemo!2026` and can also be launched directly via the **Quick Demo Access** buttons on `/login`:

- **Manager**: `ananya.sharma@crystalpeople.demo` (20 direct reports)
- **Employee (4-month history)**: `aarav.patel@crystalpeople.demo`
- **Employee (0 reviews — empty state test)**: `rohan.verma@crystalpeople.demo`

---

## AI Integration Overview

1. Employees click **Generate AI Insights** on a reviewed month.
2. The server verifies session ownership (`review.employee_id === auth.uid()`), fetches up to 3 prior reviews, and computes averages & MoM deltas in TypeScript.
3. A SHA-256 `input_hash` is checked against `ai_insights` to serve cached results or detect edits made by a manager.
4. All PII is stripped and manager feedback is isolated inside `<manager_comment>` delimiters before calling Groq.
5. Responses are Zod-validated and stored in `ai_insights`. Failures (`429`, timeout, upstream errors) surface clean retry controls without fake AI output.

---

## Testing & Quality Checks

```bash
npm test          # Vitest unit & service-authorization tests
npm run typecheck # TypeScript strict check
npm run lint      # ESLint
npm run build     # Production Next.js build
```

---

## Deployment (Vercel)

1. Push the repository to GitHub (verify `.env.local` is gitignored).
2. Import the repository into Vercel and set environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `GROQ_API_KEY`
   - `GROQ_MODEL`
3. Deploy and verify Manager login, Employee login, review submission/editing, timeline/charts, and live Groq AI coaching on the hosted URL.

---

## Screenshots

### Sign-In & Demo Quick Access
![Crystal People Login](docs/screenshots/login.png)

### Manager Dashboard
![Manager Dashboard](docs/screenshots/manager-dashboard.png)

### Employee Dashboard & Historical Trend
![Employee Dashboard](docs/screenshots/employee-dashboard.png)

### AI Performance Coach
![AI Performance Coach](docs/screenshots/ai-coach.png)

---

## Additional Documentation

- [One-Page Technical Document](docs/technical-document.md)
- [AI Design Note](docs/ai-design-note.md)

## Known Limitations

- Single-manager hierarchy (`profiles.manager_id`) rather than multi-tier org trees.
- Groq free-tier rate limits apply when regenerating multiple insights rapidly (mitigated by `input_hash` caching).
- Demo reviewer presets are intended for evaluation; production usage should use SSO/MFA.
