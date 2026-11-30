import { cookies } from "next/headers";
import { API_BASE_URL, TOKEN_COOKIE, cookieOptions, hasClientHeader, json, upstreamUnreachable } from "@/lib/server/config";

export async function POST(request: Request): Promise<Response> {
  if (!hasClientHeader(request)) return json({ statusCode: 403, message: "Missing client header" }, 403);

  let input: { email?: unknown; password?: unknown };
  try {
    input = await request.json();
  } catch {
    return json({ statusCode: 400, message: "Invalid request body" }, 400);
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      // Only the fields the backend DTO allows (it rejects unknown properties).
      body: JSON.stringify({ email: input.email, password: input.password }),
      cache: "no-store",
    });
  } catch {
    return upstreamUnreachable();
  }

  const data = (await upstream.json().catch(() => null)) as
    | { access_token?: string; user?: unknown; message?: unknown }
    | null;

  if (!upstream.ok || !data?.access_token) {
    return json(data ?? { statusCode: upstream.status, message: "Login failed" }, upstream.ok ? 502 : upstream.status);
  }

  (await cookies()).set(TOKEN_COOKIE, data.access_token, cookieOptions);
  return json({ user: data.user });
}
