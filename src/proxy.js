import { NextResponse } from "next/server";
import { COOKIE_NAMES, ROLE_LOGIN, verifySession } from "@/lib/session";

const PUBLIC_DRIVER_PATHS = ["/driver/login", "/driver/register"];

export async function proxy(request) {
  const { pathname } = request.nextUrl;

  let role = null;
  if (pathname.startsWith("/app")) role = "user";
  else if (pathname.startsWith("/driver")) role = "driver";
  else if (pathname.startsWith("/admin")) role = "admin";
  if (!role) return NextResponse.next();

  if (role === "driver" && PUBLIC_DRIVER_PATHS.some((path) => pathname.startsWith(path))) {
    return NextResponse.next();
  }
  if (role === "admin" && pathname.startsWith("/admin/login")) {
    return NextResponse.next();
  }

  const token = request.cookies.get(COOKIE_NAMES[role])?.value;
  const session = await verifySession(token);

  if (!session || session.role !== role) {
    const url = request.nextUrl.clone();
    url.pathname = ROLE_LOGIN[role];
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/app/:path*", "/driver/:path*", "/admin/:path*"],
};
