import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/**
 * Reversible storage for the administrator's password view.
 * Values are encrypted with AES-256-GCM using a key derived from the server's
 * auth cookie secret, so the database never holds a plain-text password.
 */
function key(): Buffer {
  const secret = process.env.NEON_AUTH_COOKIE_SECRET || process.env.DATABASE_URL || "";
  if (!secret) throw new Error("Password storage key is not configured.");
  return createHash("sha256").update(`zytrixtoken-member-password:${secret}`).digest();
}

export function encryptMemberPassword(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptMemberPassword(value: string | null | undefined): string | null {
  if (!value) return null;
  const [version, ivText, tagText, dataText] = value.split(".");
  if (version !== "v1" || !ivText || !tagText || !dataText) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(ivText, "base64url"));
    decipher.setAuthTag(Buffer.from(tagText, "base64url"));
    const plain = Buffer.concat([decipher.update(Buffer.from(dataText, "base64url")), decipher.final()]);
    return plain.toString("utf8");
  } catch {
    return null;
  }
}
