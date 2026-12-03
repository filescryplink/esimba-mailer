import { NextRequest, NextResponse } from "next/server";
import { createOAuthState } from "@/lib/auth";
import { googleAuthUrl } from "@/lib/google";

/** Bắt đầu đăng nhập Google: chuyển tới accounts.google.com. */
export async function GET(req: NextRequest) {
  const state = await createOAuthState();
  const url = googleAuthUrl(state);
  if (!url) {
    return NextResponse.redirect(
      new URL("/login?error=config", req.url)
    );
  }
  return NextResponse.redirect(url);
}
