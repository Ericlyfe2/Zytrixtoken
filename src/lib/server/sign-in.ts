import { getAuth } from "@/lib/server/auth";

/**
 * Server-side email and password sign-in, used by the username/phone and admin sign-in routes.
 *
 * It hands the request straight to the Neon Auth handler (the same one behind
 * /api/auth/[...path]), so Neon Auth checks the password exactly as it does for an email
 * sign-in, and answers with the session cookie that the calling route returns to the browser.
 * It runs in the same process on purpose: a fetch to our own URL would arrive from the
 * server's address, so every visitor would share one per-address limit. The calling route
 * applies the sign-in limits itself, with the visitor's real address.
 */
export interface SignInResult {
  ok: boolean;
  message: string;
  setCookies: string[];
}

export async function signIn(email: string, password: string, request: Request): Promise<SignInResult> {
  const origin = new URL(request.url).origin;
  const headers = new Headers({ "content-type": "application/json", origin, cookie: request.headers.get("cookie") ?? "" });
  for (const name of ["user-agent", "x-forwarded-for", "x-real-ip"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  let response: Response;
  try {
    const inner = new Request(`${origin}/api/auth/sign-in/email`, {
      method: "POST",
      headers,
      body: JSON.stringify({ email, password }),
    });
    response = await getAuth().handler().POST(inner, { params: Promise.resolve({ path: ["sign-in", "email"] }) });
  } catch {
    return { ok: false, message: "The sign-in service did not answer.", setCookies: [] };
  }

  const setCookies = response.headers.getSetCookie?.() ?? [];
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    return { ok: false, message: body?.message ?? "Wrong password.", setCookies: [] };
  }
  return { ok: true, message: "", setCookies };
}

/** Ends the session through the same proxy, so the cleared cookie reaches the browser. */
export async function signOut(request: Request): Promise<SignInResult> {
  const origin = new URL(request.url).origin;
  try {
    const response = await fetch(`${origin}/api/auth/sign-out`, {
      method: "POST",
      headers: { "content-type": "application/json", origin, cookie: request.headers.get("cookie") ?? "" },
      body: "{}",
    });
    return { ok: response.ok, message: "", setCookies: response.headers.getSetCookie?.() ?? [] };
  } catch {
    return { ok: false, message: "The sign-out service did not answer.", setCookies: [] };
  }
}

/** Changes the signed-in user's password and signs out their other sessions. */
export async function changePassword(currentPassword: string, newPassword: string, request: Request): Promise<SignInResult> {
  const origin = new URL(request.url).origin;
  try {
    const response = await fetch(`${origin}/api/auth/change-password`, {
      method: "POST",
      headers: { "content-type": "application/json", origin, cookie: request.headers.get("cookie") ?? "" },
      body: JSON.stringify({ currentPassword, newPassword, revokeOtherSessions: true }),
      redirect: "manual",
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      return { ok: false, message: body?.message ?? "The current password is not correct.", setCookies: [] };
    }
    return { ok: true, message: "", setCookies: response.headers.getSetCookie?.() ?? [] };
  } catch {
    return { ok: false, message: "The sign-in service did not answer.", setCookies: [] };
  }
}

/** Builds a JSON response that also carries the provider's session cookies. */
export function withCookies(body: unknown, setCookies: string[]): Response {
  const headers = new Headers({ "content-type": "application/json" });
  for (const cookie of setCookies) headers.append("set-cookie", cookie);
  return new Response(JSON.stringify(body), { status: 200, headers });
}
