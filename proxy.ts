import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

// Every page and API route requires a valid login cookie, except the login itself.
// Route handlers check the session again (defense in depth).
export async function proxy(req: NextRequest) {
  const token = req.cookies.get("rc_session")?.value;
  const secret = process.env.SESSION_SECRET;
  let ok = false;
  if (token && secret && secret.length >= 32) {
    try {
      await jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ["HS256"] });
      ok = true;
    } catch {
      ok = false;
    }
  }
  if (ok) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = {
  matcher: ["/((?!login|api/auth/login|_next/static|_next/image|favicon.ico).*)"],
};
