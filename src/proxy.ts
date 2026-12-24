import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/auth/supabase/proxy";

/** Refreshes the Supabase session before pages and API routes run. A no-op without Supabase env vars. */
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // Everything except Next's static files and images, metadata files, image/video assets and
    // the public landing-page showcase API.
    "/((?!_next/static|_next/image|api/showcase|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|mp4|webm)$).*)",
  ],
};
