import { randomInt } from "node:crypto";
import { ApiError, rateLimit, requireAdmin, route } from "@/lib/server/api";
import { query, queryOne } from "@/lib/server/db";
import { encryptMemberPassword } from "@/lib/server/password-vault";
import { resetUserPassword } from "@/lib/server/sign-in";

export const dynamic = "force-dynamic";

// No 0/O, 1/l/I, so the password can be read out over the phone without mistakes.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

/** 12 characters from a secure random source, in groups of four for reading aloud. */
function temporaryPassword(): string {
  let out = "";
  for (let i = 0; i < 12; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return `${out.slice(0, 4)}-${out.slice(4, 8)}-${out.slice(8)}`;
}

/**
 * Gives a member a new temporary password and signs them out everywhere.
 * The password is kept encrypted in the app database so an administrator can view it
 * again in the member profile. Neon Auth receives the password and keeps only its hash.
 * The member must choose a new one at their next sign-in. Administrators cannot reset
 * another administrator, or themselves, here.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return route(async () => {
    const admin = await requireAdmin({ write: true });
    await rateLimit(`admin-password-reset:${admin.id}`, 10, 60, "Too many password resets. Wait an hour and try again.");
    const { id } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ApiError("Member not found.", 404);

    const member = await queryOne<{ id: string; auth_user_id: string; username: string; role: string }>(
      "select id, auth_user_id::text, username, role from members where id = $1",
      [id],
    );
    if (!member) throw new ApiError("Member not found.", 404);
    if (member.id === admin.id) throw new ApiError("Change your own password from the profile menu.");
    if (member.role === "admin") throw new ApiError("Another administrator's password cannot be reset here.");

    const password = temporaryPassword();
    const result = await resetUserPassword(member.auth_user_id, password, request);
    if (!result.ok) {
      console.warn("[password reset]", result.message);
      throw new ApiError("The password could not be reset. Try again, or check System health.", 502);
    }

    await query("update members set must_change_password = true, password_cipher = $2 where id = $1", [
      member.id,
      encryptMemberPassword(password),
    ]);
    await query(
      `insert into audit_log (actor_id, action, target_id, detail)
       values ($1::uuid, 'reset_member_password', $2::uuid, jsonb_build_object('username', $3::text))`,
      [admin.id, member.id, member.username],
    );
    return Response.json({ ok: true, temporaryPassword: password });
  });
}
