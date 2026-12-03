import { NextRequest, NextResponse } from "next/server";
import {
  ensureMigrated,
  getDb,
  vnNowIso,
} from "@/lib/db/client";
import { normalizeEmail } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** GET /api/contacts?status=&q=&page=&limit= — danh sách liên hệ. */
export async function GET(req: NextRequest) {
  await ensureMigrated();
  const db = getDb();
  const sp = req.nextUrl.searchParams;
  const status = sp.get("status") || "";
  const q = (sp.get("q") || "").trim().toLowerCase();
  const page = Math.max(1, Number(sp.get("page") || "1"));
  const limit = Math.min(100, Math.max(10, Number(sp.get("limit") || "50")));
  const offset = (page - 1) * limit;

  const where: string[] = [];
  const args: (string | number)[] = [];
  if (status) {
    where.push("status = ?");
    args.push(status);
  }
  if (q) {
    where.push("(LOWER(email) LIKE ? OR LOWER(company) LIKE ? OR LOWER(region) LIKE ?)");
    args.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const { rows } = await db.execute({
    sql: `SELECT * FROM contacts ${whereSql} ORDER BY id ASC LIMIT ? OFFSET ?`,
    args: [...args, limit, offset],
  });
  const total = await db.execute({
    sql: `SELECT COUNT(*) AS n FROM contacts ${whereSql}`,
    args,
  });
  return NextResponse.json({
    contacts: rows,
    total: Number(total.rows[0]?.n ?? 0),
    page,
    limit,
  });
}

/** POST /api/contacts/add — thêm 1 liên hệ thủ công. */
export async function POST(req: NextRequest) {
  await ensureMigrated();
  const db = getDb();
  const body = (await req.json().catch(() => ({}))) as {
    email?: string;
    company?: string;
    phone?: string;
    region?: string;
  };
  const email = normalizeEmail(body.email);
  if (!email) {
    return NextResponse.json({ error: "Email không hợp lệ." }, { status: 400 });
  }
  const suppressed = await db.execute({
    sql: "SELECT reason FROM suppressions WHERE email = ?",
    args: [email],
  });
  if (suppressed.rows[0]) {
    return NextResponse.json(
      { error: `Email này đang bị chặn (${suppressed.rows[0].reason}) — không thể thêm.` },
      { status: 409 }
    );
  }
  const now = vnNowIso();
  try {
    await db.execute({
      sql: `INSERT INTO contacts (email, company, phone, region, status, source, created_at, updated_at)
            VALUES (?, ?, ?, ?, 'pending', 'manual', ?, ?)`,
      args: [
        email,
        (body.company ?? "").trim() || null,
        (body.phone ?? "").trim() || null,
        (body.region ?? "").trim() || null,
        now,
        now,
      ],
    });
  } catch {
    return NextResponse.json(
      { error: "Email đã tồn tại trong danh sách." },
      { status: 409 }
    );
  }
  return NextResponse.json({ ok: true, email });
}
