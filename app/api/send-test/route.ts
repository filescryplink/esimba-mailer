import { NextRequest, NextResponse } from "next/server";
import { sendTest } from "@/lib/send-engine";
import { normalizeEmail } from "@/lib/utils";

export const dynamic = "force-dynamic";

/**
 * POST /api/send-test — gửi thử mẫu 1 tới 1 địa chỉ.
 * Body: { to: "test@example.com" }. Vẫn tính vào daily cap và ghi log.
 */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { to?: string };
  const to = normalizeEmail(body.to);
  if (!to) {
    return NextResponse.json({ error: "Email nhận thử không hợp lệ." }, { status: 400 });
  }
  const result = await sendTest(to);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true, resendId: result.resendId });
}
