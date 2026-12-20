#!/usr/bin/env node
/**
 * Creates or repairs the super admin account. Safe to run again.
 *
 *   ZYTRIX_ADMIN_USERNAME=owner \
 *   ZYTRIX_ADMIN_PHONE=0241234567 \
 *   ZYTRIX_ADMIN_EMAIL=owner@example.com \
 *   ZYTRIX_ADMIN_BOOTSTRAP_PASSWORD='...' \
 *   node scripts/admin-bootstrap.mjs
 *
 * The password is sent once to Neon Auth (Managed Better Auth), which hashes and
 * stores it. This script never writes the password to the database or a log.
 * It also never changes an existing password: change that from the admin screen.
 */
import { readFileSync } from "node:fs";
import { scryptSync, randomBytes } from "node:crypto";
import pg from "pg";

const { Pool } = pg;

/** Reads ZYTRIX_ADMIN_<name>, falling back to the older VELTRIX_ADMIN_<name> so existing setups keep working. */
const adminEnv = (name) => process.env[`ZYTRIX_ADMIN_${name}`] ?? process.env[`VELTRIX_ADMIN_${name}`];

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    try {
      for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
        const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
        if (match && process.env[match[1]] === undefined) {
          process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
        }
      }
    } catch {
      /* no file */
    }
  }
}

const hashPin = (pin) => {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(pin, salt, 64).toString("hex")}`;
};

const walletId = () => `ZTX-WAL-${Array.from({ length: 6 }, () => Math.floor(Math.random() * 10)).join("")}`;

async function main() {
  loadEnv();

  const phone = (adminEnv("PHONE") ?? "").replace(/\D/g, "");
  const email = (adminEnv("EMAIL") ?? "").trim().toLowerCase();
  const password = adminEnv("BOOTSTRAP_PASSWORD") ?? "";
  const baseUrl = process.env.NEON_AUTH_BASE_URL ?? "";
  const databaseUrl = process.env.DATABASE_URL ?? "";

  if (!phone || phone.length < 9) throw new Error("Set ZYTRIX_ADMIN_PHONE to the administrator phone number.");
  if (!email.includes("@")) throw new Error("Set ZYTRIX_ADMIN_EMAIL to the administrator email address.");
  if (!password || password.length < 10) throw new Error("Set ZYTRIX_ADMIN_BOOTSTRAP_PASSWORD to at least 10 characters.");
  if (!baseUrl) throw new Error("NEON_AUTH_BASE_URL is not set.");
  if (!databaseUrl) throw new Error("DATABASE_URL is not set.");

  const authUser = await ensureAuthUser(baseUrl, email, password);
  console.log(`auth: user ${authUser.id} is ready for ${email}`);

  const pool = new Pool({ connectionString: databaseUrl?.replace(/([?&]sslmode=)require\b/, "$1verify-full"), max: 2 });
  try {
    const existing = await pool.query("select id, role, phone, email from members where email = $1 or phone = $2", [email, phone]);
    const found = existing.rows[0];

    if (found) {
      await pool.query(
        `update members
            set role = 'admin', status = 'active', email = $2, auth_user_id = $3,
                must_change_password = coalesce(must_change_password, true),
                username = coalesce($4, username)
          where id = $1`,
        [found.id, email, authUser.id, adminEnv("USERNAME")?.trim().slice(0, 20) || null],
      );
      console.log(`db: promoted member ${found.id} to admin (password not changed)`);
    } else {
      const username = (adminEnv("USERNAME") ?? "owner").trim().slice(0, 20);
      const inserted = await pool.query(
        `insert into members (auth_user_id, email, username, phone, wallet_id, pin_hash, role, must_change_password)
         values ($1, $2, $3, $4, $5, $6, 'admin', true)
         returning id`,
        [authUser.id, email, username, phone, walletId(), hashPin(randomBytes(4).toString("hex").slice(0, 4).replace(/\D/g, "0"))],
      );
      console.log(`db: created admin member ${inserted.rows[0].id}`);
    }

    // Neon Auth's own admin role lets this account reset member passwords from the console.
    // The browser cannot use it directly: the app's auth proxy refuses Neon Auth's admin endpoints.
    const role = await pool.query(`update neon_auth."user" set role = 'admin' where id::text = $1`, [String(authUser.id)]);
    console.log(role.rowCount === 1 ? "auth: admin role set" : "auth: WARNING, admin role not set (user not found in neon_auth)");

    const check = await pool.query("select count(*)::int as admins from members where role = 'admin'");
    console.log(`db: ${check.rows[0].admins} administrator account(s) now exist`);
    console.log("done: sign in at /admin/login with the admin username and the bootstrap password.");
    console.log("The screen asks for a new password after the first sign-in.");
  } finally {
    await pool.end();
  }
}

async function ensureAuthUser(baseUrl, email, password) {
  const signUp = await fetch(`${baseUrl}/sign-up/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: new URL(baseUrl).origin },
    body: JSON.stringify({ email, password, name: "Administrator" }),
  });

  if (signUp.ok) {
    const body = await signUp.json();
    if (body?.user?.id) return { id: body.user.id };
    throw new Error("Neon Auth created no user id. Check NEON_AUTH_BASE_URL.");
  }

  // The account may exist already. Sign in to prove the password and read the id.
  const signIn = await fetch(`${baseUrl}/sign-in/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: new URL(baseUrl).origin },
    body: JSON.stringify({ email, password }),
  });
  if (signIn.ok) {
    const body = await signIn.json();
    if (body?.user?.id) return { id: body.user.id };
  }
  const text = await signIn.text().catch(() => "");
  throw new Error(`Neon Auth refused the account. ${text.slice(0, 200)}`);
}

main().catch((error) => {
  console.error("bootstrap failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
