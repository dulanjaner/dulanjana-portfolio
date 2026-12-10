
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  isSupabaseConfigured,
  getNormalizedSupabaseUrl,
} from "./client";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const pathname = request.nextUrl.pathname;
  const isLoginPage = pathname === "/admin/login";

  // Allow the login page to load, but fail closed for protected admin routes.
  if (!isSupabaseConfigured()) {
    if (pathname.startsWith("/admin") && !isLoginPage) {
      return NextResponse.redirect(
        new URL("/admin/login?error=auth_unavailable", request.url)
      );
    }

    return supabaseResponse;
  }

  const supabaseUrl = getNormalizedSupabaseUrl()!;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );

          supabaseResponse = NextResponse.next({
            request,
          });

          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Always validate the user with Supabase Auth.
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  const redirectWithCookies = (destination: URL) => {
    const response = NextResponse.redirect(destination);

    supabaseResponse.cookies.getAll().forEach((cookie) => {
      response.cookies.set(cookie);
    });

    return response;
  };

  // Unauthenticated users cannot access protected admin routes.
  if (pathname.startsWith("/admin") && !isLoginPage && (authError || !user)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("redirectTo", pathname);

    return redirectWithCookies(loginUrl);
  }

  // Verify administrator authorization, not just authentication.
  if (pathname.startsWith("/admin") && !isLoginPage && user) {
    const {
      data: adminRecord,
      error: adminError,
    } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminError || !adminRecord) {
      console.error(
        "[Admin Authorization] Access denied:",
        adminError?.message ?? "User is not an administrator."
      );

      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/admin/login";
      loginUrl.search = "";
      loginUrl.searchParams.set("error", "unauthorized");

      return redirectWithCookies(loginUrl);
    }
  }

  return supabaseResponse;
}
