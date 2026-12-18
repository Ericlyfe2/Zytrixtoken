import { ApiError, clientIp, rateLimit, TOO_MANY } from "@/lib/server/api";
import { getAuth } from "@/lib/server/auth";

type RouteHandler = (request: Request, context: { params: Promise<{ path: string[] }> }) => Promise<Response> | Response;

/** The auth calls that can be used to guess passwords, create accounts in bulk or send emails. */
function limitsFor(path: string): { bucket: string; max: number; minutes: number }[] | null {
  if (path === "sign-out" || path === "get-session") return null;
  if (path.startsWith("sign-up/")) return [{ bucket: "auth-sign-up", max: 5, minutes: 60 }];
  if (path.startsWith("sign-in/")) return [{ bucket: "auth-sign-in", max: 10, minutes: 15 }];
  // Password reset, email codes, verification and the rest.
  return [{ bucket: "auth-other", max: 10, minutes: 15 }];
}

/** Better Auth's own error shape, so the browser client shows the message. */
function tooMany(message: string): Response {
  return Response.json({ code: "TOO_MANY_REQUESTS", message }, { status: 429 });
}

async function guard(request: Request, path: string): Promise<Response | null> {
  const limits = limitsFor(path);
  if (!limits) return null;
  const ip = await clientIp();
  try {
    for (const { bucket, max, minutes } of limits) await rateLimit(`${bucket}:${ip}`, max, minutes);
    // Sign-in is also counted per email address, so one account cannot be guessed at from many addresses.
    if (path === "sign-in/email") {
      const body = (await request.clone().json().catch(() => null)) as { email?: unknown } | null;
      const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
      if (email) await rateLimit(`auth-sign-in-email:${email}`, 10, 15);
    }
    return null;
  } catch (error) {
    if (error instanceof ApiError && error.status === 429) return tooMany(TOO_MANY);
    // The counter lives in the app database. If that is down, sign-in still goes
    // through: Neon Auth runs separately and has its own protection.
    console.error("[auth limit]", error instanceof Error ? error.message : error);
    return null;
  }
}

function forward(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"): RouteHandler {
  return async (request, context) => {
    if (method !== "GET") {
      const { path } = await context.params;
      const refused = await guard(request, (path ?? []).join("/"));
      if (refused) return refused;
    }
    const handler = getAuth().handler() as unknown as Record<string, RouteHandler>;
    return handler[method](request, context);
  };
}

// Every Managed Better Auth request goes through this proxy.
export const GET = forward("GET");
export const POST = forward("POST");
export const PUT = forward("PUT");
export const PATCH = forward("PATCH");
export const DELETE = forward("DELETE");
