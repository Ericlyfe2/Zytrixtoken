import { z } from "zod";
import { ApiError, clientIp, rateLimit, readJson, route } from "@/lib/server/api";
import { query } from "@/lib/server/db";
import { countRecent, recordEvent } from "@/lib/server/limits";
import type { MemberRow } from "@/lib/server/mappers";
import { encryptMemberPassword } from "@/lib/server/password-vault";
import { signIn, withCookies } from "@/lib/server/sign-in";
import { normalizePhone } from "@/lib/wallet/validate";

export const dynamic = "force-dynamic";

const FAIL_BUCKET = "login-fail";
const MAX_FAILS = 5;
const WINDOW_MINUTES = 15;
const TOO_MANY = "Too many attempts. Wait 15 minutes and try again.";
const GENERIC = "The details you entered are not correct.";

const schema = z.object({
  identifier: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
});

/**
 * The stored phone as its 9 national digits, whatever form it was saved in
 * (0241234567, 233241234567 or +233 24 123 4567), so it matches what the member types.
 */
const NATIONAL_PHONE_SQL = `
  case
    when regexp_replace(phone, '\\D', '', 'g') ~ '^0[0-9]{9}$' then substr(regexp_replace(phone, '\\D', '', 'g'), 2)
    when regexp_replace(phone, '\\D', '', 'g') ~ '^233[0-9]{9}$' then substr(regexp_replace(phone, '\\D', '', 'g'), 4)
    else regexp_replace(phone, '\\D', '', 'g')
  end`;

/** The accounts this sign-in could mean: the email owner, the phone owner, the username owner. */
async function findCandidates(identifier: string): Promise<{ members: MemberRow[]; key: string }> {
  if (identifier.includes("@")) {
    const email = identifier.toLowerCase();
    return { members: await query<MemberRow>("select * from members where lower(email) = $1", [email]), key: `email:${email}` };
  }
  const phone = normalizePhone(identifier);
  const username = identifier.toLowerCase();
  const members: MemberRow[] = [];
  if (phone) {
    members.push(...(await query<MemberRow>(`select * from members where ${NATIONAL_PHONE_SQL} = $1 order by created_at`, [phone.slice(1)])));
  }
  // A username may be all digits, so a phone-shaped value is checked as a username too.
  for (const row of await query<MemberRow>("select * from members where lower(username) = $1", [username])) {
    if (!members.some((m) => m.id === row.id)) members.push(row);
  }
  return { members, key: phone ? `phone:${phone}` : `username:${username}` };
}

/**
 * Sign-in with an email address, a phone number or a username, for members and administrators.
 * The server finds the account's email (never sent to the browser) and lets Neon Auth check
 * the password. Unknown accounts and wrong passwords get the same answer, so neither is revealed.
 * Limits: 10 tries per address and per email in 15 minutes (shared with the email sign-in),
 * and 5 failures per typed email, phone or username lock it for 15 minutes.
 */
export async function POST(request: Request) {
  return route(async () => {
    const parsed = schema.safeParse(await readJson(request));
    if (!parsed.success) throw new ApiError("Enter your email, phone number or username, and your password.");
    const { identifier, password } = parsed.data;

    await rateLimit(`auth-sign-in:${await clientIp()}`, 10, 15, TOO_MANY);
    const { members, key } = await findCandidates(identifier);
    const failBucket = `${FAIL_BUCKET}:${key}`;
    if ((await countRecent(failBucket, WINDOW_MINUTES)) >= MAX_FAILS) throw new ApiError(TOO_MANY, 429);

    // Normally one account. If a phone number is also someone's username, the password decides.
    for (const member of members.slice(0, 3)) {
      const email = member.email.trim().toLowerCase();
      await rateLimit(`auth-sign-in-email:${email}`, 10, 15, TOO_MANY);
      const result = await signIn(email, password, request);
      if (!result.ok || result.setCookies.length === 0) continue;

      // Backfill the encrypted password view for accounts created before it existed.
      await query("update members set last_login_at = now(), password_cipher = coalesce(password_cipher, $2) where id = $1", [
        member.id,
        encryptMemberPassword(password),
      ]);
      if (member.role === "admin") {
        await query(
          `insert into audit_log (actor_id, action, target_id, detail)
           values ($1::uuid, 'admin_login', $1::uuid, jsonb_build_object('username', $2::text))`,
          [member.id, member.username],
        );
      }
      return withCookies({ ok: true, role: member.role }, result.setCookies);
    }

    await recordEvent(failBucket);
    throw new ApiError(GENERIC, 401);
  });
}
