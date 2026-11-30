import { cookies } from "next/headers";
import { TOKEN_COOKIE, hasClientHeader, json } from "@/lib/server/config";

export async function POST(request: Request): Promise<Response> {
  if (!hasClientHeader(request)) return json({ statusCode: 403, message: "Missing client header" }, 403);
  (await cookies()).delete(TOKEN_COOKIE);
  return json({ ok: true });
}
