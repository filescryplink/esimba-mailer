/**
 * Google OAuth 2.0 (authorization-code flow) — đăng nhập quản trị.
 * Chỉ tài khoản trong ADMIN_EMAILS (mặc định breaths.bale@gmail.com)
 * mới được cấp session. Không dùng thư viện ngoài, chỉ fetch thuần.
 */

export const DEFAULT_REDIRECT_URI =
  "https://esimba-mailer.vercel.app/api/auth/google/callback";

export const DEFAULT_ADMIN_EMAILS = ["breaths.bale@gmail.com"];

export function googleRedirectUri(): string {
  return process.env.GOOGLE_REDIRECT_URI || DEFAULT_REDIRECT_URI;
}

/** Danh sách email được phép đăng nhập (viết thường, đã trim). */
export function adminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS;
  if (!raw) return DEFAULT_ADMIN_EMAILS;
  const list = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.length ? list : DEFAULT_ADMIN_EMAILS;
}

export function googleAuthUrl(state: string): string | null {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return null;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
    access_type: "online",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

type TokenResponse = {
  access_token?: string;
  error?: string;
  error_description?: string;
};

export async function exchangeCodeForAccessToken(
  code: string
): Promise<{ accessToken?: string; error?: string }> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return { error: "config" };
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: googleRedirectUri(),
      grant_type: "authorization_code",
    }).toString(),
    signal: AbortSignal.timeout(20000),
  });
  const data = (await res.json().catch(() => ({}))) as TokenResponse;
  if (!res.ok || !data.access_token) return { error: "token" };
  return { accessToken: data.access_token };
}

type UserInfoResponse = {
  email?: string;
  email_verified?: boolean;
  error?: string;
};

export async function fetchGoogleUser(
  accessToken: string
): Promise<{
  email?: string;
  emailVerified?: boolean;
  error?: string;
}> {
  const res = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(20000),
  });
  const data = (await res.json().catch(() => ({}))) as UserInfoResponse;
  if (!res.ok || !data.email) return { error: "userinfo" };
  return { email: data.email, emailVerified: data.email_verified === true };
}
