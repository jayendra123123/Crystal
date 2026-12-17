import { requireRole } from "@/lib/auth/guards";
import { getManagerDashboard } from "@/services/dashboard.service";
import { AppShell } from "@/components/layout/AppShell";
import { ManagerDataProvider } from "@/components/providers/ManagerDataProvider";

export const dynamic = "force-dynamic";

export default async function ManagerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireRole("manager");
  const initialDashboard = await getManagerDashboard(ctx);

  return (
    <AppShell
      user={{
        id: ctx.profile.id,
        fullName: ctx.profile.full_name,
        email: ctx.profile.email,
        role: ctx.profile.role,
        department: ctx.profile.department,
        designation: ctx.profile.designation,
      }}
    >
      <ManagerDataProvider initialDashboard={initialDashboard}>
        {children}
      </ManagerDataProvider>
    </AppShell>
  );
}
