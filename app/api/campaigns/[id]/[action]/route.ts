import { NextRequest, NextResponse } from "next/server";
import {
  ensureMigrated,
  getDb,
  getSetting,
  setSetting,
  vnNowIso,
} from "@/lib/db/client";

export const dynamic = "force-dynamic";

/**
 * POST /api/campaigns/[id]/activate — kích hoạt chiến dịch này (chỉ 1 active tại 1 thời điểm).
 * POST /api/campaigns/[id]/pause — tạm dừng chiến dịch này.
 * Body: {} — action nằm ở path.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; action: string }> }
) {
  await ensureMigrated();
  const db = getDb();
  const { id, action } = await params;
  const now = vnNowIso();

  if (action === "activate") {
    // Dừng chiến dịch đang active (nếu có), rồi kích hoạt chiến dịch này
    const activeId = await getSetting("active_campaign_id");
    if (activeId && activeId !== id) {
      await db.execute({
        sql: "UPDATE campaigns SET status = 'paused', updated_at = ? WHERE id = ?",
        args: [now, Number(activeId)],
      });
    }
    await db.execute({
      sql: "UPDATE campaigns SET status = 'active', updated_at = ? WHERE id = ?",
      args: [now, Number(id)],
    });
    await setSetting("active_campaign_id", id);
    return NextResponse.json({ ok: true });
  }
  if (action === "pause") {
    await db.execute({
      sql: "UPDATE campaigns SET status = 'paused', updated_at = ? WHERE id = ?",
      args: [now, Number(id)],
    });
    const activeId = await getSetting("active_campaign_id");
    if (activeId === id) await setSetting("active_campaign_id", "");
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Action không hợp lệ." }, { status: 400 });
}
