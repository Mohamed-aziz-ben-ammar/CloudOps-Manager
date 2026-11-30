import { cookies } from "next/headers";
import { API_BASE_URL, TOKEN_COOKIE, hasClientHeader, json, upstreamUnreachable } from "@/lib/server/config";

type Ctx = { params: Promise<{ path: string[] }> };

/**
 * Authenticated pass-through to the NestJS API. The JWT lives in an httpOnly cookie, so browser
 * JavaScript never sees it; this handler turns it into the Authorization header. It also removes
 * the need for CORS on the backend.
 */
async function handle(request: Request, ctx: Ctx): Promise<Response> {
  const { path } = await ctx.params;
  if (path.some((segment) => segment === "" || segment === "." || segment === "..")) {
    return json({ statusCode: 400, message: "Invalid path" }, 400);
  }

  const method = request.method.toUpperCase();
  const mutating = method !== "GET" && method !== "HEAD";
  if (mutating && !hasClientHeader(request)) {
    return json({ statusCode: 403, message: "Missing client header" }, 403);
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(TOKEN_COOKIE)?.value;
  if (!token) return json({ statusCode: 401, message: "Not authenticated" }, 401);

  const search = new URL(request.url).search;
  const target = `${API_BASE_URL}/${path.map(encodeURIComponent).join("/")}${search}`;
  const body = mutating ? await request.text() : "";

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method,
      headers: {
        authorization: `Bearer ${token}`,
        accept: "application/json",
        ...(body ? { "content-type": "application/json" } : {}),
      },
      body: body || undefined,
      cache: "no-store",
    });
  } catch {
    return upstreamUnreachable();
  }

  // An expired or invalid JWT: drop the cookie so the client falls back to the login page.
  if (upstream.status === 401) cookieStore.delete(TOKEN_COOKIE);

  const text = await upstream.text();
  return new Response(text, {
    status: upstream.status,
    headers: {
      "content-type": upstream.headers.get("content-type") ?? "application/json",
      "cache-control": "no-store",
    },
  });
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
