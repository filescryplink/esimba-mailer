import { NextRequest, NextResponse } from "next/server";
import { runBatch } from "@/lib/send-engine";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // Vercel: tối đa 300s cho 1 lần gửi tay (90 mail × 1,5s ≈ 135s + overhead)

/**
 * POST /api/send-now — gửi tay 1 đợt (admin only, middleware đã chặn).
 * Body: { limit?: number } — mặc định gửi tới hết daily limit còn lại.
 * Bỏ qua khung giờ gửi (người gửi chủ động bấm nút).
 */
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { limit?: number };
  const limit =
    typeof body.limit === "number" && body.limit > 0
      ? Math.min(100, Math.floor(body.limit))
      : undefined;
  const result = await runBatch({ limit, source: "manual", ignoreWindow: true });
  return NextResponse.json(result);
}
