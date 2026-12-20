import { z } from "zod";
import { ApiError, readJson, requireMember, route } from "@/lib/server/api";
import { query } from "@/lib/server/db";
import { countRecent, recordEvent } from "@/lib/server/limits";
import { encryptMemberPassword } from "@/lib/server/password-vault";
import { changePassword, withCookies } from "@/lib/server/sign-in";

export const dynamic = "force-dynamic";

const schema = z.object({
  currentPassword: z.string().min(1, "Enter your current password.").max(200),
  newPassword: z.string().min(8, "Use at least 8 characters.").max(100, "Use 100 characters or fewer."),
});

/**
 * A member changes their own password through Neon Auth. Used after an administrator's
 * reset (the temporary password is the current one); the "must change" flag is cleared
 * only when Neon Auth accepts the change. Other sessions are signed out.
 */
export async function POST(request: Request) {
  return route(async () => {
    const member = await requireMember({ allowPasswordPending: true });
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError(parsed.error.issues[0]?.message ?? "The new password is not valid.");
    const { currentPassword, newPassword } = parsed.data;
    if (currentPassword === newPassword) throw new ApiError("The new password must be different from the current one.");
    if (newPassword.toLowerCase().includes(member.username.toLowerCase())) throw new ApiError("Do not use your username in your password.");

    const bucket = `member-password-fail:${member.id}`;
    if ((await countRecent(bucket, 15)) >= 5) throw new ApiError("Too many attempts. Wait 15 minutes and try again.", 429);

    const result = await changePassword(currentPassword, newPassword, request);
    if (!result.ok) {
      await recordEvent(bucket);
      throw new ApiError(result.message || "The password could not be changed.");
    }

    await query("update members set must_change_password = false, password_cipher = $2 where id = $1", [
      member.id,
      encryptMemberPassword(newPassword),
    ]);
    await query(
      `insert into audit_log (actor_id, action, target_id) values ($1::uuid, 'member_password_change', $1::uuid)`,
      [member.id],
    );
    return withCookies({ ok: true }, result.setCookies);
  });
}
