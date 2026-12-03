import { NextRequest, NextResponse } from "next/server";
import {
  ensureMigrated,
  getDb,
  getSetting,
  setSetting,
  vnNowIso,
} from "@/lib/db/client";

export const dynamic = "force-dynamic";

/** GET /api/campaigns — danh sách chiến dịch. */
export async function GET() {
  await ensureMigrated();
  const db = getDb();
  const { rows } = await db.execute(
    "SELECT * FROM campaigns ORDER BY id DESC"
  );
  const activeId = await getSetting("active_campaign_id");
  return NextResponse.json({ campaigns: rows, activeCampaignId: activeId });
}

/** POST /api/campaigns — tạo chiến dịch mới. */
export async function POST(req: NextRequest) {
  await ensureMigrated();
  const db = getDb();
  const body = (await req.json().catch(() => ({}))) as {
    name?: string;
    daily_limit?: number;
    rotation_enabled?: boolean;
    window_start?: string;
    window_end?: string;
  };
  const name = (body.name ?? "").trim();
  if (!name) {
    return NextResponse.json({ error: "Nhập tên chiến dịch." }, { status: 400 });
  }
  const dailyLimit = Math.max(
    10,
    Math.min(100, Number(body.daily_limit ?? 90) || 90)
  );
  const { rows: pending } = await db.execute(
    "SELECT COUNT(*) AS n FROM contacts WHERE status = 'pending'"
  );
  const now = vnNowIso();  const result = await db.execute({
    sql: `INSERT INTO campaigns (name, status, daily_limit, rotation_enabled, window_start, window_end, total_target, created_at, updated_at)
          VALUES (?, 'draft', ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      name,
      dailyLimit,
      body.rotation_enabled === false ? 0 : 1,
      body.window_start || "08:00",
      body.window_end || "20:00",
      Number(pending[0]?.n ?? 0),
      now,
      now,
    ],
  });
  return NextResponse.json({ ok: true, id: Number(result.lastInsertRowid) });
}
