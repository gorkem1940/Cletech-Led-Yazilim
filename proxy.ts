import { NextResponse } from "next/server";

// The private preview loads the isolated demo in a cross-site frame.
// Check the mode at runtime so an authenticated deployment stays protected
// even when both servers use the same production build.
export function proxy() {
  const response = NextResponse.next();
  if (process.env.EMBED_PREVIEW !== "true") {
    response.headers.set("X-Frame-Options", "SAMEORIGIN");
    response.headers.set("Content-Security-Policy", "frame-ancestors 'self'");
  } else if (process.env.PREVIEW_ANCESTORS)
    response.headers.set(
      "Content-Security-Policy",
      "frame-ancestors 'self' " + process.env.PREVIEW_ANCESTORS,
    );
  return response;
}
export const config = { matcher: ["/"] };
