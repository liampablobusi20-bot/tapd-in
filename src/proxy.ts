import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";
import { appEnabled, isAppEndpoint, isAppPage } from "@/lib/site";

export async function proxy(request: NextRequest) {
  // With the Tapd In app switched off the site is a plain front end: app pages go home, app endpoints
  // (text intake, Outlook, payments, downloads) answer "not found", and nothing touches the database.
  if (!appEnabled()) {
    const { pathname } = request.nextUrl;
    if (isAppEndpoint(pathname)) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (isAppPage(pathname)) return NextResponse.redirect(new URL("/", request.url));
    return NextResponse.next();
  }
  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
