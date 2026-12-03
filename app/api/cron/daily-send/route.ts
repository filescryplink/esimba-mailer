import { NextRequest, NextResponse } from "next/server";
import { runBatch } from "@/lib/send-engine";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // 90 mail × 1,5s ≈ 135s + overhead

/**
 * GET/POST /api/cron/daily-send — Vercel Cron gọi 1 lần/ngày lúc 01:00 UTC = 08:00 VN.
 * Bảo vệ: header Authorization: Bearer <CRON_SECRET> (Vercel Cron tự gửi)
 *          hoặc query ?secret=<CRON_SECRET> (gọi tay / trigger ngoài).
 * Gói Vercel Hobby chỉ cho 1 cron/ngày — KHÔNG thêm cron khác vào vercel.json.
 * Muốn gửi 3 đợt/ngày thì cần Vercel Pro, hoặc 1 dịch vụ ngoài (cron-job.org…)
 * gọi POST /api/send-now kèm cookie admin — xem README.
 */
function authorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization") ?? "";
  if (header === `Bearer ${secret}`) return true;
  if (req.nextUrl.searchParams.get("secret") === secret) return true;
  return false;
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await runBatch({ source: "cron" });
  return NextResponse.json({ ok: true, ...result });
}

export async function POST(req: NextRequest) {
  return GET(req);
}
