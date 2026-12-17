import { redirect } from "next/navigation";
import { getAuthenticatedProfile } from "@/lib/auth/guards";
import { LoginForm } from "@/components/auth/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const ctx = await getAuthenticatedProfile();
  if (ctx) {
    redirect(ctx.profile.role === "manager" ? "/manager" : "/employee");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4 py-10">
      <LoginForm />
    </main>
  );
}
