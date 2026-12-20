import { ApiError, rateLimit, readJson, route, str } from "@/lib/server/api";
import { memberData } from "@/lib/server/data";
import { query, queryOne } from "@/lib/server/db";
import { walletId as newWalletId } from "@/lib/server/ids";
import { toMember, type MemberRow } from "@/lib/server/mappers";
import { encryptMemberPassword } from "@/lib/server/password-vault";
import { hashPin } from "@/lib/server/pin";
import { memberRow, sessionUser } from "@/lib/server/session";
import { normalizePhone, validatePin, validateUsername } from "@/lib/wallet/validate";

export const dynamic = "force-dynamic";

/**
 * Creates the wallet row for a signed-in Neon Auth user. Called once, right after sign-up.
 * Sign-in is email + password; phone, username and the secret code belong to the wallet.
 */
export async function POST(request: Request) {
  return route(async () => {
    const user = await sessionUser();
    if (!user) throw new ApiError("Please sign in.", 401);
    await rateLimit(`profile:${user.id}`, 10, 60);

    const existing = await memberRow();
    if (existing) return Response.json(await memberData(existing));

    const body = await readJson(request);
    const username = str(body.username).trim();
    const phone = normalizePhone(str(body.phone));
    const pin = str(body.pin);
    // Sent once at sign-up so administrators can view the saved password in the member panel.
    const password = str(body.password);
    if (password && (password.length < 8 || password.length > 200)) {
      throw new ApiError("Use a password of 8 to 200 characters.");
    }

    const usernameError = validateUsername(username);
    if (usernameError) throw new ApiError(usernameError);
    if (!phone) throw new ApiError("Enter a valid 10-digit phone number, like 0241234567.");
    const pinError = validatePin(pin);
    if (pinError) throw new ApiError(pinError);

    const taken = await queryOne<{ username: string | null; phone: string | null }>(
      "select (select username from members where lower(username) = lower($1)) as username, (select phone from members where phone = $2) as phone",
      [username, phone],
    );
    if (taken?.username) throw new ApiError("That username is taken. Choose another one.");
    if (taken?.phone) throw new ApiError("An account with this phone number already exists. Sign in instead.");

    let row: MemberRow | null = null;
    for (let attempt = 0; attempt < 3 && !row; attempt += 1) {
      try {
        row = await queryOne<MemberRow>(
          `insert into members (auth_user_id, email, username, phone, wallet_id, pin_hash, password_cipher)
           values ($1, $2, $3, $4, $5, $6, $7)
           returning *`,
          [user.id, user.email.toLowerCase(), username, phone, newWalletId(), hashPin(pin), password ? encryptMemberPassword(password) : null],
        );
      } catch (error) {
        const code = (error as { code?: string }).code;
        if (code === "23505") {
          // A wallet id clash is retried; a username or phone clash is a real answer.
          const again = await memberRow();
          if (again) return Response.json(await memberData(again));
          throw new ApiError("That username or phone number is already used. Choose another one.");
        }
        throw error;
      }
    }
    if (!row) throw new ApiError("Could not create the wallet. Try again.", 500);

    await query(
      "insert into audit_log (actor_id, action, target_id) values ($1, 'create_member', $2)",
      [row.id, row.id],
    );
    return Response.json({ ...(await memberData(row)), member: toMember(row) });
  });
}
