/**
 * Session admin — HMAC-SHA256 qua Web Crypto API (chạy được cả ở
 * Node.js runtime lẫn Edge runtime của Next.js middleware).
 * Cookie: <timestamp>.<hmac(timestamp, ADMIN_PASSWORD)>, httpOnly, 7 ngày.
 */

const COOKIE_NAME = "esimba_admin";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 ngày

function secret(): string {
  const s = process.env.ADMIN_PASSWORD;
  if (!s) throw new Error("Thiếu ADMIN_PASSWORD — xem .env.example");
  return s;
}

async function hmacHex(data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(data)
  );
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** So sánh chuỗi theo thời gian hằng số (chống timing attack). */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Tạo giá trị cookie phiên: <timestamp>.<hmac(timestamp)> */
export async function createSessionToken(): Promise<string> {
  const ts = String(Date.now());
  const sig = await hmacHex(ts);
  return `${ts}.${sig}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<boolean> {
  if (!token) return false;
  const [ts, sig] = token.split(".");
  if (!ts || !sig || !/^\d+$/.test(ts)) return false;
  if (Date.now() - Number(ts) > SESSION_TTL_MS) return false;
  const expected = await hmacHex(ts);
  return safeEqual(sig, expected);
}

export async function sessionCookieHeader(): Promise<string> {
  return `${COOKIE_NAME}=${await createSessionToken()}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${
    SESSION_TTL_MS / 1000
  }; Secure`;
}

export function clearSessionCookieHeader(): string {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export { COOKIE_NAME };
