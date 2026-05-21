import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/dashboard", "/learn", "/admin"];
const ADMIN_ONLY = ["/admin"];
const AUTH_PAGES = ["/login", "/register", "/forgot-password"];

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const accessCookie = req.cookies.get("access_token")?.value;
  const refreshCookie = req.cookies.get("refresh_token")?.value;
  const hasAuth = Boolean(accessCookie || refreshCookie);

  if (PROTECTED.some((p) => pathname.startsWith(p)) && !hasAuth) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // Đã login mà vào trang auth → bounce về dashboard. Role-detail kiểm sau ở backend.
  if (AUTH_PAGES.some((p) => pathname === p) && hasAuth) {
    const url = req.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  // Quyền ADMIN check ở backend; proxy chỉ chặn user chưa login.
  void ADMIN_ONLY;
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/learn/:path*",
    "/admin/:path*",
    "/login",
    "/register",
    "/forgot-password",
  ],
};
