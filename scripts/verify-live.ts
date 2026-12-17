import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createServerClient } from "@supabase/ssr";

function loadLocalEnv() {
  for (const filename of [".env.local", ".env"]) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!existsSync(filePath)) continue;
    const raw = readFileSync(filePath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env) || !process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

loadLocalEnv();

const BASE_URL = process.env.VERIFY_BASE_URL ?? "http://127.0.0.1:3000";
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

function assert(condition: unknown, msg: string): asserts condition {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

async function signInAndGetCookieHeader(email: string, password: string) {
  const cookieJar = new Map<string, string>();
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return Array.from(cookieJar.entries()).map(([name, value]) => ({
          name,
          value,
        }));
      },
      setAll(cookies) {
        for (const c of cookies) {
          if (c.value) cookieJar.set(c.name, c.value);
          else cookieJar.delete(c.name);
        }
      },
    },
  });

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  assert(!error && data.user, `Login failed for ${email}: ${error?.message}`);

  const cookieHeader = Array.from(cookieJar.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");

  return { userId: data.user.id, cookieHeader };
}

async function apiFetch(
  pathname: string,
  cookieHeader?: string,
  init?: RequestInit
) {
  const res = await fetch(`${BASE_URL}${pathname}`, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
    },
    redirect: "manual",
  });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, json: json as Record<string, unknown>, headers: res.headers };
}

async function main() {
  console.log(`Verifying live server at ${BASE_URL}...`);

  // 1. Unauthenticated access checks
  const unauthApi = await apiFetch("/api/dashboard/manager");
  assert(unauthApi.status === 401, `Expected 401, got ${unauthApi.status}`);
  const unauthPage = await apiFetch("/manager");
  assert(
    unauthPage.status >= 300 && unauthPage.status < 400,
    `Expected redirect for unauth /manager, got ${unauthPage.status}`
  );
  console.log("✓ Unauthenticated route & API protections verified");

  // 2. Sign in as Manager, Employee (with history), and Employee (0 reviews)
  const mgr = await signInAndGetCookieHeader(
    "ananya.sharma@crystalpeople.demo",
    "CrystalDemo!2026"
  );
  const emp = await signInAndGetCookieHeader(
    "aarav.patel@crystalpeople.demo",
    "CrystalDemo!2026"
  );
  const newEmp = await signInAndGetCookieHeader(
    "rohan.verma@crystalpeople.demo",
    "CrystalDemo!2026"
  );

  // 3. Manager dashboard & review lifecycle
  const mgrDash = await apiFetch("/api/dashboard/manager", mgr.cookieHeader);
  assert(mgrDash.status === 200, "Manager dashboard should return 200");
  const dashData = mgrDash.json.data as {
    totalEmployees: number;
    completedReviews: number;
    pendingReviews: number;
    employees: Array<{
      id: string;
      full_name: string;
      review_status: string;
      review: { id: string } | null;
    }>;
  };
  assert(dashData.totalEmployees === 20, `Expected 20 employees, got ${dashData.totalEmployees}`);
  assert(dashData.completedReviews > 0 && dashData.pendingReviews > 0, "Expected both completed and pending reviews");
  console.log(
    `✓ Manager dashboard verified (${dashData.totalEmployees} employees: ${dashData.completedReviews} completed, ${dashData.pendingReviews} pending)`
  );

  // Invalid review score rejected (400)
  const invalidReview = await apiFetch("/api/reviews", mgr.cookieHeader, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      employee_id: emp.userId,
      review_month: "2026-12",
      output_quality: 6,
      attendance: 4,
      teamwork: 4,
      comment: "Invalid score test",
    }),
  });
  assert(invalidReview.status === 400, `Expected 400 for invalid score, got ${invalidReview.status}`);

  // Duplicate monthly review prevented (409) on Aarav (already reviewed this month)
  const currentMonth = `${new Date().getUTCFullYear()}-${String(new Date().getUTCMonth() + 1).padStart(2, "0")}`;
  const dupReview = await apiFetch("/api/reviews", mgr.cookieHeader, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      employee_id: emp.userId,
      review_month: currentMonth,
      output_quality: 5,
      attendance: 5,
      teamwork: 5,
      comment: "Duplicate test",
    }),
  });
  assert(dupReview.status === 409, `Expected 409 for duplicate monthly review, got ${dupReview.status}`);

  // Create & edit review for a past month on Rohan? Better: create for 2026-01 on a pending employee? Wait - leave seeded current-month data clean by using an older month on Rohan or restoring!
  // Let's test creating a review on Aarav for 2025-11 (or test PATCH on Aarav's latest review and restore original comment!).
  const empDashBefore = await apiFetch("/api/dashboard/employee", emp.cookieHeader);
  assert(empDashBefore.status === 200, "Employee dashboard should return 200");
  const empData = empDashBefore.json.data as {
    latestReview: {
      id: string;
      output_quality: number;
      attendance: number;
      teamwork: number;
      comment: string;
    };
    timeline: Array<{ id: string; review_month: string }>;
    deltas: { overall: number | null };
  };
  assert(empData.timeline.length >= 4, "Expected >= 4 reviews in Aarav's timeline");
  assert(empData.deltas.overall !== null, "Expected non-null MoM delta");
  console.log("✓ Invalid rating (400), duplicate prevention (409), and Employee dashboard verified");

  // 4. Cross-user isolation checks (403)
  const empCallingMgr = await apiFetch("/api/dashboard/manager", emp.cookieHeader);
  assert(empCallingMgr.status === 403, `Expected 403 for employee hitting manager API, got ${empCallingMgr.status}`);

  const empReadingOther = await apiFetch(`/api/employees/${newEmp.userId}`, emp.cookieHeader);
  assert(empReadingOther.status === 403, `Expected 403 for employee reading another employee, got ${empReadingOther.status}`);
  console.log("✓ Cross-role & cross-employee 403 isolation verified");

  // 5. 0-review employee state
  const emptyEmpDash = await apiFetch("/api/dashboard/employee", newEmp.cookieHeader);
  assert(emptyEmpDash.status === 200, "0-review employee dashboard should return 200");
  const emptyData = emptyEmpDash.json.data as {
    latestReview: unknown;
    timeline: unknown[];
  };
  assert(emptyData.latestReview === null && emptyData.timeline.length === 0, "Expected null latestReview & empty timeline for Rohan");
  console.log("✓ Zero-review employee empty state verified");

  // 6. Live Groq AI Coaching + DB Caching + Invalidation on Review Edit
  const reviewId = empData.latestReview.id;
  const aiGen = await apiFetch("/api/ai/insights", emp.cookieHeader, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reviewId }),
  });
  assert(aiGen.status === 200, `Expected 200 from Groq AI endpoint, got ${aiGen.status}: ${JSON.stringify(aiGen.json)}`);
  const aiPayload = aiGen.json.data as {
    summary: string;
    strengths: string[];
    action_plan: unknown[];
    next_month_goal: string;
    cached: boolean;
  };
  assert(
    aiPayload.summary.length > 10 &&
      aiPayload.strengths.length > 0 &&
      aiPayload.action_plan.length > 0 &&
      aiPayload.next_month_goal.length > 5,
    "AI response structure invalid"
  );
  console.log(`✓ Live Groq AI Coaching generated & persisted (cached=${aiPayload.cached})`);

  // Repeat call should hit cache
  const aiCached = await apiFetch("/api/ai/insights", emp.cookieHeader, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reviewId }),
  });
  assert((aiCached.json.data as { cached: boolean }).cached === true, "Second call should hit Supabase AI cache");
  console.log("✓ AI result caching verified (cached=true)");

  // Manager edits the review -> AI insight becomes stale -> then restore original comment
  const origComment = empData.latestReview.comment;
  const patchRes = await apiFetch(`/api/reviews/${reviewId}`, mgr.cookieHeader, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      comment: `${origComment} Verified follow-up note.`,
    }),
  });
  assert(patchRes.status === 200, "Manager PATCH review should return 200");

  const staleCheck = await apiFetch(`/api/ai/insights/${reviewId}`, emp.cookieHeader);
  assert(staleCheck.status === 200 && (staleCheck.json.data as { isStale: boolean }).isStale === true, "Editing review must invalidate AI cache (isStale=true)");

  // Restore original comment and refresh AI cache so DB stays spotless
  await apiFetch(`/api/reviews/${reviewId}`, mgr.cookieHeader, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ comment: origComment }),
  });
  await apiFetch("/api/ai/insights", emp.cookieHeader, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reviewId, forceRefresh: true }),
  });
  console.log("✓ Review edit & AI cache invalidation/refresh verified");
  console.log("\nALL LIVE VERIFICATION CHECKS PASSED.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
