import { NextResponse } from "next/server";
import { ensureMigrated, getDb } from "@/lib/db/client";

export const dynamic = "force-dynamic";

/** GET /api/suppressions — danh sách chặn (không bao giờ gửi lại). */
export async function GET() {
  await ensureMigrated();
  const db = getDb();
  const { rows } = await db.execute(
    "SELECT * FROM suppressions ORDER BY created_at DESC LIMIT 500"
  );
  return NextResponse.json({ suppressions: rows });
}
