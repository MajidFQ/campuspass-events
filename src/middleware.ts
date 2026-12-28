import { getToken } from "next-auth/jwt";
import { type NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const headers = new Headers(request.headers);
  const id = headers.get("x-correlation-id") || crypto.randomUUID();
  headers.set("x-correlation-id", id);
  let response = NextResponse.next({ request: { headers } });

  const staff = pathname === "/staff" || pathname.startsWith("/staff/");
  if (staff || pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    const token = await getToken({ req: request });
    if (!token?.accessToken) {
      const login = new URL("/login", request.url);
      login.searchParams.set("callbackUrl", pathname + search);
      response = NextResponse.redirect(login);
    } else if (staff && token.role !== "staff") {
      response = NextResponse.redirect(new URL("/dashboard", request.url));
    } else if (!staff && token.role !== "student") {
      response = NextResponse.redirect(new URL("/staff", request.url));
    }
  }
  response.headers.set("x-correlation-id", id);
  return response;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.svg$).*)"] };
