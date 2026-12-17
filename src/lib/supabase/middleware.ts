import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refreshes/verifies the Supabase auth session on page requests using fast local
 * JWT verification (getClaims) before falling back to getUser only when needed.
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

  const hasAuthCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-"));

  const { pathname } = request.nextUrl;
  const isManagerRoute = pathname.startsWith("/manager");
  const isEmployeeRoute = pathname.startsWith("/employee");
  const isLoginRoute = pathname === "/login";
  const isRootRoute = pathname === "/";

  // Fast exit for visitors with zero Supabase cookies
  if (!hasAuthCookie) {
    if (isManagerRoute || isEmployeeRoute) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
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

  // Fast local JWT claims verification (1ms when JWKS is warm)
  const { data: claimsData } = await supabase.auth.getClaims();
  let userId = claimsData?.claims?.sub as string | undefined;
  let role = (
    claimsData?.claims?.user_metadata as Record<string, unknown> | undefined
  )?.role as string | undefined;

  // Fall back to getUser() only if claims are missing/expired to allow refresh token rotation
  if (!userId) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    userId = user?.id;
    role = user?.user_metadata?.role as string | undefined;
  }

  if (!userId) {
    if (isManagerRoute || isEmployeeRoute) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return supabaseResponse;
  }

  if (isLoginRoute || isRootRoute || isManagerRoute || isEmployeeRoute) {
    if (role !== "manager" && role !== "employee") {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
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
