import { cookies } from "next/headers";
import { API_BASE_URL, TOKEN_COOKIE, json, upstreamUnreachable } from "@/lib/server/config";

/**
 * Validates the cookie against the backend (GET /users/profile accepts any authenticated role) and
 * returns the current user. The backend has no /auth/me endpoint, so this is the closest equivalent.
 */
export async function GET(): Promise<Response> {
  const cookieStore = await cookies();
  const token = cookieStore.get(TOKEN_COOKIE)?.value;
  if (!token) return json({ statusCode: 401, message: "Not authenticated" }, 401);

  let upstream: Response;
  try {
    upstream = await fetch(`${API_BASE_URL}/users/profile`, {
      headers: { authorization: `Bearer ${token}`, accept: "application/json" },
      cache: "no-store",
    });
  } catch {
    return upstreamUnreachable();
  }

  if (upstream.status === 401 || upstream.status === 404) {
    cookieStore.delete(TOKEN_COOKIE);
    return json({ statusCode: 401, message: "Session expired" }, 401);
  }
  if (!upstream.ok) return json({ statusCode: upstream.status, message: "Could not load profile" }, upstream.status);

  const profile = (await upstream.json()) as { idUser: string; email: string; fullName: string; role: string };
  return json({ user: { id: profile.idUser, email: profile.email, fullName: profile.fullName, role: profile.role } });
}
