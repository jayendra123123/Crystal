import { requireRole } from "@/lib/auth/guards";
import { AppShell } from "@/components/layout/AppShell";

export const dynamic = "force-dynamic";

export default async function EmployeeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireRole("employee");

  return (
    <AppShell
      user={{
        id: profile.id,
        fullName: profile.full_name,
        email: profile.email,
        role: profile.role,
        department: profile.department,
        designation: profile.designation,
      }}
    >
      {children}
    </AppShell>
  );
}
