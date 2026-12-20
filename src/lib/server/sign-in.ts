import { getAuth } from "@/lib/server/auth";

/**
 * Server-side calls to Neon Auth (Managed Better Auth): sign-in, sign-out, password changes
 * and the administrator's password reset.
 *
 * Each call is handed straight to the Neon Auth handler (the same one behind
 * /api/auth/[...path]), carrying the visitor's origin, cookie, user agent and address, so
 * Neon Auth treats it exactly like the browser's own request and answers with the session
 * cookie that the calling route returns to the browser. It runs in the same process on
 * purpose: a fetch to our own URL would arrive from the server's address, so every visitor
 * would share one per-address limit. The calling route applies the limits itself.
 */
export interface SignInResult {
  ok: boolean;
  message: string;
  setCookies: string[];
}

async function callAuth(path: string, body: unknown, request: Request, fallbackError: string): Promise<SignInResult> {
  const origin = new URL(request.url).origin;
  const headers = new Headers({ "content-type": "application/json", origin, cookie: request.headers.get("cookie") ?? "" });
  for (const name of ["user-agent", "x-forwarded-for", "x-real-ip"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  let response: Response;
  try {
    const inner = new Request(`${origin}/api/auth/${path}`, { method: "POST", headers, body: JSON.stringify(body) });
    response = await getAuth().handler().POST(inner, { params: Promise.resolve({ path: path.split("/") }) });
  } catch {
    return { ok: false, message: "The sign-in service did not answer.", setCookies: [] };
  }
  const setCookies = response.headers.getSetCookie?.() ?? [];
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { message?: string } | null;
    return { ok: false, message: data?.message ?? fallbackError, setCookies: [] };
  }
  return { ok: true, message: "", setCookies };
}

export function signIn(email: string, password: string, request: Request): Promise<SignInResult> {
  return callAuth("sign-in/email", { email, password }, request, "Wrong password.");
}

/** Ends the session, so the cleared cookie reaches the browser. */
export function signOut(request: Request): Promise<SignInResult> {
  return callAuth("sign-out", {}, request, "The sign-out did not go through.");
}

/** Changes the signed-in user's password and signs out their other sessions. */
export function changePassword(currentPassword: string, newPassword: string, request: Request): Promise<SignInResult> {
  return callAuth(
    "change-password",
    { currentPassword, newPassword, revokeOtherSessions: true },
    request,
    "The current password is not correct.",
  );
}

/**
 * Administrator only: gives another user a new password and signs them out everywhere.
 * Neon Auth refuses unless the signed-in user has the "admin" role in its own user table
 * (set by scripts/admin-bootstrap.mjs); the browser cannot reach these endpoints (see the
 * auth proxy), so every reset goes through the audited admin route.
 */
export async function resetUserPassword(authUserId: string, newPassword: string, request: Request): Promise<SignInResult> {
  const set = await callAuth("admin/set-user-password", { userId: authUserId, newPassword }, request, "The password could not be reset.");
  if (!set.ok) return set;
  const revoke = await callAuth("admin/revoke-user-sessions", { userId: authUserId }, request, "The member's sessions could not be ended.");
  return revoke.ok ? { ok: true, message: "", setCookies: [] } : revoke;
}

/** Builds a JSON response that also carries the provider's session cookies. */
export function withCookies(body: unknown, setCookies: string[]): Response {
  const headers = new Headers({ "content-type": "application/json" });
  for (const cookie of setCookies) headers.append("set-cookie", cookie);
  return new Response(JSON.stringify(body), { status: 200, headers });
}
