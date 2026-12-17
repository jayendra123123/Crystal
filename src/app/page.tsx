import { redirect } from "next/navigation";
import { getAuthenticatedProfile } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export default async function RootPage() {
  const ctx = await getAuthenticatedProfile();
  if (!ctx) {
    redirect("/login");
  }
  redirect(ctx.profile.role === "manager" ? "/manager" : "/employee");
}
