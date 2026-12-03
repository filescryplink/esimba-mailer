import { NextRequest, NextResponse } from "next/server";
import { sessionCookieHeader, verifyOAuthState } from "@/lib/auth";
import {
  adminEmails,
  exchangeCodeForAccessToken,
  fetchGoogleUser,
} from "@/lib/google";

function loginRedirect(req: NextRequest, code: string): NextResponse {
  return NextResponse.redirect(new URL(`/login?error=${code}`, req.url));
}

/** Callback Google OAuth: đổi code → token → userinfo → cấp session. */
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;

  // Người dùng bấm từ chối trên màn hình Google
  if (params.get("error")) return loginRedirect(req, "denied");

  const code = params.get("code");
  const state = params.get("state");
  if (!code || !state) return loginRedirect(req, "missing");

  // Chống CSRF + chống dùng lại state quá hạn
  if (!(await verifyOAuthState(state))) return loginRedirect(req, "state");

  const { accessToken, error: tokenError } =
    await exchangeCodeForAccessToken(code);
  if (tokenError || !accessToken) return loginRedirect(req, tokenError ?? "token");

  const { email, emailVerified, error: userError } =
    await fetchGoogleUser(accessToken);
  if (userError || !email) return loginRedirect(req, userError ?? "userinfo");
  if (!emailVerified) return loginRedirect(req, "unverified");

  // Chỉ tài khoản trong danh sách cho phép mới đăng nhập được
  if (!adminEmails().includes(email.toLowerCase())) {
    return loginRedirect(req, "not_allowed");
  }

  const res = NextResponse.redirect(new URL("/", req.url));
  res.headers.set("Set-Cookie", await sessionCookieHeader());
  return res;
}
