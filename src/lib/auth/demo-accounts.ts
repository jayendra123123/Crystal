export interface DemoAccountPreset {
  label: string;
  description: string;
  role: "manager" | "employee";
  email: string;
  password: string;
}

export const DEMO_PASSWORD = "CrystalDemo!2026";

export const DEMO_ACCOUNTS: DemoAccountPreset[] = [
  {
    label: "Demo Manager",
    description: "Ananya Sharma · Engineering & Operations Manager (20 reports)",
    role: "manager",
    email: "ananya.sharma@crystalpeople.demo",
    password: DEMO_PASSWORD,
  },
  {
    label: "Demo Employee",
    description: "Aarav Patel · Cold Chain Engineer (4 months history)",
    role: "employee",
    email: "aarav.patel@crystalpeople.demo",
    password: DEMO_PASSWORD,
  },
  {
    label: "New Employee (0 Reviews)",
    description: "Rohan Verma · Logistics Analyst (empty state test)",
    role: "employee",
    email: "rohan.verma@crystalpeople.demo",
    password: DEMO_PASSWORD,
  },
];
