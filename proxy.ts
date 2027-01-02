import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth/server";

const guard = auth.middleware({
  loginUrl: "/login",
});

/** Same protection as before, but keeps the page the visitor wanted as ?next= so login returns them there. */
export default async function proxy(request: NextRequest): Promise<NextResponse> {
  const response = await guard(request);
  const location = response.headers.get("location");
  if (location && response.status >= 300 && response.status < 400) {
    const target = new URL(location, request.url);
    if (target.pathname === "/login" && !target.searchParams.has("next")) {
      target.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
      response.headers.set("location", target.toString());
    }
  }
  return response;
}

export const config = {
  matcher: [
    "/ai/:path*",
    "/dashboard/:path*",
    "/profile/:path*",
    "/settings/:path*",
    "/admin/:path*",
    "/projects/:path*",
    "/activity/:path*",
    "/artifacts/:path*",
    "/connectors/:path*",
    "/skills/:path*",
    "/plugins/:path*",
    "/memory/:path*",
    "/models/:path*",
    "/providers/:path*",
    "/personality/:path*",
  ],
};
