"use client";

import * as React from "react";
import { Building2, Lock, Mail, ArrowRight, ShieldCheck, User } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { DEMO_ACCOUNTS, type DemoAccountPreset } from "@/lib/auth/demo-accounts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function LoginForm() {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [demoLoadingEmail, setDemoLoadingEmail] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const performSignIn = async (targetEmail: string, targetPassword: string) => {
    setErrorMessage(null);
    const supabase = createClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: targetEmail.trim(),
      password: targetPassword,
    });

    if (error || !data.user) {
      const msg = error?.message ?? "Invalid email or password.";
      setErrorMessage(msg);
      toast.error(msg);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();

    if (profileError || !profile) {
      const msg = "Account profile not found. Please contact your administrator.";
      setErrorMessage(msg);
      toast.error(msg);
      return;
    }

    toast.success("Signed in to Crystal People");
    window.location.assign(
      profile.role === "manager" ? "/manager" : "/employee"
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMessage("Please enter both email and password.");
      return;
    }
    setLoading(true);
    try {
      await performSignIn(email, password);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Unable to sign in right now.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (preset: DemoAccountPreset) => {
    setEmail(preset.email);
    setPassword(preset.password);
    setDemoLoadingEmail(preset.email);
    try {
      await performSignIn(preset.email, preset.password);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Unable to sign in with demo account.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setDemoLoadingEmail(null);
    }
  };

  const isBusy = loading || demoLoadingEmail !== null;

  return (
    <div className="w-full max-w-md space-y-5">
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#0f2744] text-white shadow-sm">
          <Building2 className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0f2744]">
          Crystal People
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Meaningful feedback. Continuous growth.
        </p>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">Sign in to your workspace</CardTitle>
          <CardDescription>
            Enter your Crystal Group email and password or select a demo role below.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="email">Work Email</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@crystalpeople.demo"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isBusy}
                  className="pl-9"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isBusy}
                  className="pl-9"
                  required
                />
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {errorMessage}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isBusy}>
              {loading ? "Signing in..." : "Sign in"}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-slate-400 font-medium">
                Quick Demo Access
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {DEMO_ACCOUNTS.map((preset) => {
              const isPresetLoading = demoLoadingEmail === preset.email;
              return (
                <button
                  key={preset.email}
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleDemoLogin(preset)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-left transition-colors hover:border-[#0f2744]/40 hover:bg-slate-100/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3a5f] disabled:opacity-60 cursor-pointer"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white border border-slate-200 text-[#0f2744]">
                      {preset.role === "manager" ? (
                        <ShieldCheck className="h-4 w-4" />
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {isPresetLoading ? "Signing in..." : preset.label}
                        </span>
                        <Badge
                          variant={preset.role === "manager" ? "default" : "neutral"}
                          className="text-[10px] px-1.5 py-0"
                        >
                          {preset.role}
                        </Badge>
                      </div>
                      <p className="truncate text-[11px] text-slate-500">
                        {preset.description}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
