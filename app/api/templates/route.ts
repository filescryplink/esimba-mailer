import { NextResponse } from "next/server";
import { ensureMigrated, getDb } from "@/lib/db/client";

export const dynamic = "force-dynamic";

/** GET /api/templates — danh sách mẫu theo thứ tự xoay. */
export async function GET() {
  await ensureMigrated();
  const db = getDb();
  const { rows } = await db.execute(
    "SELECT * FROM templates ORDER BY rotation_order ASC"
  );
  return NextResponse.json({ templates: rows });
}
