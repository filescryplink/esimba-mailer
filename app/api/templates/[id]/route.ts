import { NextRequest, NextResponse } from "next/server";
import { ensureMigrated, getDb, vnNowIso } from "@/lib/db/client";

export const dynamic = "force-dynamic";

/** PATCH /api/templates/[id] — sửa mẫu / bật-tắt / đổi thứ tự xoay. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await ensureMigrated();
  const db = getDb();
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as {
    name?: string;
    subject?: string;
    html_body?: string;
    text_body?: string;
    rotation_order?: number;
    is_active?: number;
  };
  const sets: string[] = [];
  const args: (string | number)[] = [];
  for (const key of ["name", "subject", "html_body", "text_body"] as const) {
    if (typeof body[key] === "string") {
      sets.push(`${key} = ?`);
      args.push(body[key] as string);
    }
  }
  if (typeof body.rotation_order === "number") {
    sets.push("rotation_order = ?");
    args.push(body.rotation_order);
  }
  if (typeof body.is_active === "number") {
    sets.push("is_active = ?");
    args.push(body.is_active ? 1 : 0);
  }
  if (sets.length === 0) {
    return NextResponse.json({ error: "Không có gì để cập nhật." }, { status: 400 });
  }
  sets.push("updated_at = ?");
  args.push(vnNowIso(), Number(id));
  await db.execute({
    sql: `UPDATE templates SET ${sets.join(", ")} WHERE id = ?`,
    args,
  });
  return NextResponse.json({ ok: true });
}
