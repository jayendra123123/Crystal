"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  Clock,
  Sparkles,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Building2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PageFade } from "@/components/layout/PageFade";

export type UserRole = "manager" | "employee";

export interface AppShellUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  department: string;
  designation: string;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MANAGER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/manager", icon: LayoutDashboard },
  { label: "Employees", href: "/manager/employees", icon: Users },
  { label: "Reviews", href: "/manager/reviews", icon: ClipboardCheck },
];

const EMPLOYEE_NAV: NavItem[] = [
  { label: "Dashboard", href: "/employee", icon: LayoutDashboard },
  { label: "Timeline", href: "/employee/timeline", icon: Clock },
  { label: "AI Coach", href: "/employee/insights", icon: Sparkles },
];

interface AppShellProps {
  user: AppShellUser;
  onSignOut?: () => Promise<void> | void;
  children: React.ReactNode;
}

/**
 * Shared application shell providing Crystal People branding, collapsible
 * desktop sidebar navigation, responsive mobile drawer, and user session actions.
 */
export function AppShell({ user, onSignOut, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  React.useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const navItems = user.role === "manager" ? MANAGER_NAV : EMPLOYEE_NAV;

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      if (onSignOut) {
        await onSignOut();
      } else {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        await supabase.auth.signOut();
        router.replace("/login");
      }
    } finally {
      setSigningOut(false);
    }
  };

  const initials = user.fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="min-h-screen flex bg-[#f8fafc] text-slate-900">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={cn(
          "hidden md:flex sticky top-0 h-screen flex-col border-r border-slate-200 bg-white transition-all duration-200 shrink-0",
          collapsed ? "w-[72px]" : "w-64"
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-4">
          <Link
            href={user.role === "manager" ? "/manager" : "/employee"}
            className="flex items-center gap-2.5 overflow-hidden"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0f2744] text-white shadow-xs">
              <Building2 className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight text-[#0f2744]">
                  Crystal People
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  Meaningful feedback.
                </p>
              </div>
            )}
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="h-8 w-8 text-slate-400 hover:text-slate-700"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/manager" &&
                item.href !== "/employee" &&
                pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-[#0f2744] text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                  collapsed && "justify-center px-2"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-slate-100 p-3">
          {!collapsed ? (
            <div className="mb-2 flex items-center gap-2.5 rounded-lg bg-slate-50 p-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0f2744] text-xs font-semibold text-white">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {user.fullName}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {user.designation}
                </p>
              </div>
            </div>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            onClick={handleSignOut}
            disabled={signingOut}
            className={cn(
              "w-full text-slate-600 hover:bg-red-50 hover:text-red-700",
              collapsed ? "justify-center px-2" : "justify-start"
            )}
            title={collapsed ? "Sign out" : undefined}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{signingOut ? "Signing out..." : "Sign out"}</span>}
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 md:hidden">
          <Link
            href={user.role === "manager" ? "/manager" : "/employee"}
            className="flex items-center gap-2"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0f2744] text-white">
              <Building2 className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold text-[#0f2744]">
              Crystal People
            </span>
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </header>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="fixed inset-0 z-50 md:hidden"
          >
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <div className="fixed inset-y-0 left-0 flex w-72 flex-col bg-white shadow-xl">
              <div className="flex h-14 items-center justify-between border-b border-slate-100 px-4">
                <span className="text-sm font-bold text-[#0f2744]">
                  Crystal People
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
              <nav className="flex-1 overflow-y-auto space-y-1 p-3">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    pathname === item.href ||
                    (item.href !== "/manager" &&
                      item.href !== "/employee" &&
                      pathname.startsWith(item.href));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-[#0f2744] text-white"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              <div className="border-t border-slate-100 p-4">
                <div className="mb-3">
                  <p className="text-sm font-semibold text-slate-900">
                    {user.fullName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {user.designation} · {user.department}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="w-full justify-start text-red-600 hover:bg-red-50 hover:text-red-700"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{signingOut ? "Signing out..." : "Sign out"}</span>
                </Button>
              </div>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <PageFade>{children}</PageFade>
        </main>
      </div>
    </div>
  );
}
