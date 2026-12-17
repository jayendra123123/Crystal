import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refreshes the Supabase auth session on page requests and enforces
 * route-level redirects without extra redundant database queries.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return supabaseResponse;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isManagerRoute = pathname.startsWith("/manager");
  const isEmployeeRoute = pathname.startsWith("/employee");
  const isLoginRoute = pathname === "/login";
  const isRootRoute = pathname === "/";

  if (!user) {
    if (isManagerRoute || isEmployeeRoute) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return supabaseResponse;
  }

  // Fast role check using verified user metadata first; falls back to profiles table only if absent
  if (isLoginRoute || isRootRoute || isManagerRoute || isEmployeeRoute) {
    let role = user.user_metadata?.role as string | undefined;
    if (role !== "manager" && role !== "employee") {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      role = profile?.role;
    }

    if (role === "manager" && (isLoginRoute || isRootRoute || isEmployeeRoute)) {
      const dest = request.nextUrl.clone();
      dest.pathname = "/manager";
      dest.search = "";
      return NextResponse.redirect(dest);
    }

    if (role === "employee" && (isLoginRoute || isRootRoute || isManagerRoute)) {
      const dest = request.nextUrl.clone();
      dest.pathname = "/employee";
      dest.search = "";
      return NextResponse.redirect(dest);
    }
  }

  return supabaseResponse;
}
