export const UNAUTHORIZED_EVENT = "cloudops:unauthorized";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: string[],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Query;
  signal?: AbortSignal;
  /** Do not treat a 401 as "session expired" (used by the login form itself). */
  skipAuthRedirect?: boolean;
}

function buildQuery(query?: Query): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

/** NestJS errors are { statusCode, message: string | string[], error }. */
function parseError(status: number, payload: unknown): ApiError {
  if (payload && typeof payload === "object" && "message" in payload) {
    const m = (payload as { message: unknown }).message;
    if (Array.isArray(m)) return new ApiError(String(m[0] ?? "Validation failed"), status, m.map(String));
    if (typeof m === "string") return new ApiError(m, status);
  }
  return new ApiError(status >= 500 ? "Something went wrong on the server." : "Request failed.", status);
}

/** Single entry point to the backend. Calls go to the Next /bff proxy, never directly to the API. */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, query, signal, skipAuthRedirect } = options;
  let response: Response;
  try {
    response = await fetch(`/bff${path}${buildQuery(query)}`, {
      method,
      signal,
      headers: {
        accept: "application/json",
        "x-cloudops-client": "web",
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("Network error. Check your connection.", 0);
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuthRedirect && typeof window !== "undefined") {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    throw parseError(response.status, payload);
  }
  return payload as T;
}
