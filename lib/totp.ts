/* RFC 6238 TOTP over HMAC-SHA1, implemented with Web Crypto so the Account
 * Security page can verify an authenticator-style code for real. The secret is
 * a base32 string exactly like the ones Google Authenticator stores. */

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** Random 16-char base32 secret (80 bits), displayed in 4-char groups. */
export function generateTotpSecret(length = 16): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => BASE32_ALPHABET[b % 32]).join("");
}

/** otpauth:// URI for QR codes. */
export function otpauthUri(secret: string, account: string, issuer = "TradeX") {
  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`;
}

function base32Decode(secret: string): Uint8Array {
  const clean = secret.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const char of clean) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx < 0) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

async function hmacSha1(key: Uint8Array, message: Uint8Array): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    key.buffer as ArrayBuffer,
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, message.buffer as ArrayBuffer);
  return new Uint8Array(sig);
}

/** The 6-digit code for a secret at a 30s time step (defaults to now). */
export async function totp(secret: string, atMs = Date.now(), step = 30): Promise<string> {
  const counterValue = Math.floor(atMs / 1000 / step);
  const message = new Uint8Array(8);
  let c = counterValue;
  for (let i = 7; i >= 0; i--) {
    message[i] = c & 0xff;
    c = Math.floor(c / 256);
  }
  const digest = await hmacSha1(base32Decode(secret), message);
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    (digest[offset + 1] << 16) |
    (digest[offset + 2] << 8) |
    digest[offset + 3];
  return String(binary % 1_000_000).padStart(6, "0");
}

/** Seconds until the current code rotates. */
export function secondsRemaining(atMs = Date.now()): number {
  return 30 - Math.floor((atMs / 1000) % 30);
}

/** Groups a raw secret into 4-char blocks for display. */
export function formatSecret(secret: string): string {
  return secret.replace(/(.{4})/g, "$1 ").trim();
}

/** True when `code` matches the secret's code for now or the adjacent step. */
export async function verifyTotp(secret: string, code: string): Promise<boolean> {
  const clean = code.replace(/\D/g, "");
  if (clean.length !== 6) return false;
  const now = Date.now();
  for (const at of [now, now - 30_000, now + 30_000]) {
    if ((await totp(secret, at)) === clean) return true;
  }
  return false;
}
