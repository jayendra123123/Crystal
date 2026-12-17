import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { DEMO_PASSWORD } from "../src/lib/auth/demo-accounts";

/**
 * Loads environment variables from .env.local or .env without external dependencies.
 */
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

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local / environment."
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

interface SeedUser {
  full_name: string;
  email: string;
  role: "manager" | "employee";
  department: string;
  designation: string;
  historyPattern: "full_4m" | "pending_current_3m" | "single_review" | "none" | "manager";
}

const SEED_MANAGER: SeedUser = {
  full_name: "Ananya Sharma",
  email: "ananya.sharma@crystalpeople.demo",
  role: "manager",
  department: "Engineering & Operations",
  designation: "Head of Operations & Delivery",
  historyPattern: "manager",
};

const SEED_EMPLOYEES: SeedUser[] = [
  {
    full_name: "Aarav Patel",
    email: "aarav.patel@crystalpeople.demo",
    role: "employee",
    department: "Engineering",
    designation: "Cold Chain Telemetry Engineer",
    historyPattern: "full_4m",
  },
  {
    full_name: "Meera Nair",
    email: "meera.nair@crystalpeople.demo",
    role: "employee",
    department: "Cold Chain Operations",
    designation: "Fleet Monitoring Specialist",
    historyPattern: "full_4m",
  },
  {
    full_name: "Vikram Desai",
    email: "vikram.desai@crystalpeople.demo",
    role: "employee",
    department: "Logistics",
    designation: "Route Dispatch Coordinator",
    historyPattern: "full_4m",
  },
  {
    full_name: "Priya Krishnan",
    email: "priya.krishnan@crystalpeople.demo",
    role: "employee",
    department: "Quality Assurance",
    designation: "QA Compliance Analyst",
    historyPattern: "full_4m",
  },
  {
    full_name: "Kabir Malhotra",
    email: "kabir.malhotra@crystalpeople.demo",
    role: "employee",
    department: "Engineering",
    designation: "Backend Systems Developer",
    historyPattern: "full_4m",
  },
  {
    full_name: "Sneha Kulkarni",
    email: "sneha.kulkarni@crystalpeople.demo",
    role: "employee",
    department: "Finance & Admin",
    designation: "Billing & Audit Associate",
    historyPattern: "full_4m",
  },
  {
    full_name: "Arjun Reddy",
    email: "arjun.reddy@crystalpeople.demo",
    role: "employee",
    department: "Cold Chain Operations",
    designation: "Thermal Packaging Lead",
    historyPattern: "full_4m",
  },
  {
    full_name: "Diya Chatterjee",
    email: "diya.chatterjee@crystalpeople.demo",
    role: "employee",
    department: "Quality Assurance",
    designation: "Validation Test Engineer",
    historyPattern: "full_4m",
  },
  {
    full_name: "Siddharth Joshi",
    email: "siddharth.joshi@crystalpeople.demo",
    role: "employee",
    department: "Logistics",
    designation: "Hub Operations Executive",
    historyPattern: "full_4m",
  },
  {
    full_name: "Kavya Menon",
    email: "kavya.menon@crystalpeople.demo",
    role: "employee",
    department: "Engineering",
    designation: "Frontend UI Engineer",
    historyPattern: "full_4m",
  },
  {
    full_name: "Nikhil Bansal",
    email: "nikhil.bansal@crystalpeople.demo",
    role: "employee",
    department: "Cold Chain Operations",
    designation: "Warehouse Supervisor",
    historyPattern: "full_4m",
  },
  {
    full_name: "Ishita Bose",
    email: "ishita.bose@crystalpeople.demo",
    role: "employee",
    department: "Finance & Admin",
    designation: "Vendor Operations Analyst",
    historyPattern: "full_4m",
  },
  {
    full_name: "Devansh Kapoor",
    email: "devansh.kapoor@crystalpeople.demo",
    role: "employee",
    department: "Logistics",
    designation: "Inventory Control Specialist",
    historyPattern: "full_4m",
  },
  {
    full_name: "Tanvi Deshmukh",
    email: "tanvi.deshmukh@crystalpeople.demo",
    role: "employee",
    department: "Quality Assurance",
    designation: "Audit Documentation Officer",
    historyPattern: "full_4m",
  },
  // 3 employees with prior reviews but pending current-month review
  {
    full_name: "Harshvardhan Rao",
    email: "harsh.rao@crystalpeople.demo",
    role: "employee",
    department: "Engineering",
    designation: "IoT Sensor Technician",
    historyPattern: "pending_current_3m",
  },
  {
    full_name: "Nandini Iyer",
    email: "nandini.iyer@crystalpeople.demo",
    role: "employee",
    department: "Cold Chain Operations",
    designation: "Shift Reliability Coordinator",
    historyPattern: "pending_current_3m",
  },
  {
    full_name: "Pranav Kulkarni",
    email: "pranav.kulkarni@crystalpeople.demo",
    role: "employee",
    department: "Logistics",
    designation: "Regional Carrier Planner",
    historyPattern: "pending_current_3m",
  },
  // 2 employees with a single review only (edge case: no MoM delta)
  {
    full_name: "Zoya Mirza",
    email: "zoya.mirza@crystalpeople.demo",
    role: "employee",
    department: "Quality Assurance",
    designation: "Junior QA Associate",
    historyPattern: "single_review",
  },
  {
    full_name: "Karan Thakur",
    email: "karan.thakur@crystalpeople.demo",
    role: "employee",
    department: "Finance & Admin",
    designation: "Accounts Coordinator",
    historyPattern: "single_review",
  },
  // 1 employee with 0 reviews (edge case: empty dashboard & timeline)
  {
    full_name: "Rohan Verma",
    email: "rohan.verma@crystalpeople.demo",
    role: "employee",
    department: "Logistics",
    designation: "Logistics Analyst",
    historyPattern: "none",
  },
];

function monthOffsetIso(offsetFromCurrent: number): string {
  const now = new Date();
  const d = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offsetFromCurrent, 1)
  );
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

const COMMENT_TEMPLATES: Array<{
  scores: [number, number, number];
  comment: string;
}> = [
  {
    scores: [3, 4, 3],
    comment:
      "Delivered assigned deliverables on schedule. Documentation around handoffs needs clearer step-by-step notes for shift transitions.",
  },
  {
    scores: [4, 4, 4],
    comment:
      "Noticeable improvement in checklist thoroughness and timely escalation of cold-chain alerts. Collaborated smoothly across dispatch and QA.",
  },
  {
    scores: [4, 5, 4],
    comment:
      "Maintained 100% on-time shift readiness and helped onboard two teammates on telemetry dashboards. Keep prioritizing proactive root-cause notes.",
  },
  {
    scores: [5, 4, 5],
    comment:
      "Outstanding ownership during peak shipment week. Resolved sensor calibration issues rapidly and supported cross-team troubleshooting with clarity.",
  },
];

async function ensureAuthUser(
  user: SeedUser,
  existingByEmail: Map<string, string>
): Promise<string> {
  const existingId = existingByEmail.get(user.email.toLowerCase());
  if (existingId) {
    await supabase.auth.admin.updateUserById(existingId, {
      password: DEMO_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: user.full_name, role: user.role },
    });
    return existingId;
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email: user.email,
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: user.full_name, role: user.role },
  });

  if (error || !data.user) {
    throw new Error(`Failed creating auth user ${user.email}: ${error?.message}`);
  }
  return data.user.id;
}

async function main() {
  console.log("Fetching existing Supabase Auth users...");
  const existingByEmail = new Map<string, string>();
  let page = 1;
  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (error) throw error;
    for (const u of data.users) {
      if (u.email) existingByEmail.set(u.email.toLowerCase(), u.id);
    }
    if (data.users.length < 200) break;
    page += 1;
  }

  // 1. Seed manager
  const managerId = await ensureAuthUser(SEED_MANAGER, existingByEmail);
  const { error: mgrProfileErr } = await supabase.from("profiles").upsert(
    {
      id: managerId,
      full_name: SEED_MANAGER.full_name,
      email: SEED_MANAGER.email,
      role: SEED_MANAGER.role,
      department: SEED_MANAGER.department,
      designation: SEED_MANAGER.designation,
      manager_id: null,
    },
    { onConflict: "id" }
  );
  if (mgrProfileErr) throw mgrProfileErr;
  console.log(`Seeded manager: ${SEED_MANAGER.full_name} (${SEED_MANAGER.email})`);

  // 2. Seed 20 employees + reviews
  const reviewsToUpsert: Array<{
    employee_id: string;
    manager_id: string;
    review_month: string;
    output_quality: number;
    attendance: number;
    teamwork: number;
    comment: string;
  }> = [];

  for (let idx = 0; idx < SEED_EMPLOYEES.length; idx += 1) {
    const emp = SEED_EMPLOYEES[idx];
    const empId = await ensureAuthUser(emp, existingByEmail);

    const { error: empProfileErr } = await supabase.from("profiles").upsert(
      {
        id: empId,
        full_name: emp.full_name,
        email: emp.email,
        role: emp.role,
        department: emp.department,
        designation: emp.designation,
        manager_id: managerId,
      },
      { onConflict: "id" }
    );
    if (empProfileErr) throw empProfileErr;

    const offsets =
      emp.historyPattern === "full_4m"
        ? [3, 2, 1, 0]
        : emp.historyPattern === "pending_current_3m"
          ? [3, 2, 1]
          : emp.historyPattern === "single_review"
            ? [0]
            : [];

    offsets.forEach((offset, stepIdx) => {
      const template =
        COMMENT_TEMPLATES[(stepIdx + idx) % COMMENT_TEMPLATES.length];
      // Slight deterministic variance per employee so charts look realistic
      const bump = idx % 3 === 0 ? 0 : idx % 3 === 1 ? -1 : 1;
      const clamp = (n: number) => Math.max(1, Math.min(5, n));

      reviewsToUpsert.push({
        employee_id: empId,
        manager_id: managerId,
        review_month: monthOffsetIso(offset),
        output_quality: clamp(template.scores[0] + (stepIdx === 0 ? bump : 0)),
        attendance: clamp(template.scores[1]),
        teamwork: clamp(template.scores[2] + (stepIdx === offsets.length - 1 ? 0 : bump)),
        comment: template.comment,
      });
    });
  }

  if (reviewsToUpsert.length > 0) {
    const { error: reviewErr } = await supabase
      .from("performance_reviews")
      .upsert(reviewsToUpsert, { onConflict: "employee_id,review_month" });
    if (reviewErr) throw reviewErr;
  }

  console.log(
    `Seeded ${SEED_EMPLOYEES.length} employees and ${reviewsToUpsert.length} monthly reviews.`
  );
  console.log("Demo password for all seeded accounts:", DEMO_PASSWORD);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
