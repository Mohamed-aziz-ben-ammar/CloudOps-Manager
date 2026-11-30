// Server-only helpers shared by the /bff route handlers. Never import from client components.
export const TOKEN_COOKIE = "cloudops_token";
export const CLIENT_HEADER = "x-cloudops-client";
export const CLIENT_HEADER_VALUE = "web";

export const API_BASE_URL = (process.env.API_BASE_URL ?? "http://localhost:4000").replace(/\/+$/, "");

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  // Matches the backend JWT lifetime (expiresIn: '1d'). The backend stays the authority on expiry.
  maxAge: 60 * 60 * 24,
};

/** Mutating requests must carry a custom header, which cross-site forms cannot set (CSRF defence in depth). */
export function hasClientHeader(request: Request): boolean {
  return request.headers.get(CLIENT_HEADER) === CLIENT_HEADER_VALUE;
}

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

export function upstreamUnreachable(): Response {
  return json({ statusCode: 502, message: "Cannot reach the CloudOps API. Is the backend running?" }, 502);
}
