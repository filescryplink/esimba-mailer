import { NextRequest, NextResponse } from "next/server";
import { ensureMigrated, getDb, vnNowIso } from "@/lib/db/client";
import { normalizeEmail } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface ImportRow {
  email: string | null;
  company?: string;
  phone?: string;
  region?: string;
}

interface PreviewRow extends ImportRow {
  verdict: "new" | "duplicate" | "invalid" | "suppressed";
  reason?: string;
}

async function classify(rows: ImportRow[]): Promise<PreviewRow[]> {
  const db = getDb();
  // Lấy toàn bộ email đã có (tối đa vài nghìn — đủ cho danh sách hiện tại)
  const existing = new Set<string>();
  let offset = 0;
  for (;;) {
    const { rows: batch } = await db.execute({
      sql: "SELECT email FROM contacts LIMIT 1000 OFFSET ?",
      args: [offset],
    });
    if (batch.length === 0) break;
    for (const r of batch) existing.add(String(r.email));
    offset += batch.length;
  }
  const suppressed = new Set<string>();
  const { rows: sup } = await db.execute("SELECT email FROM suppressions");
  for (const r of sup) suppressed.add(String(r.email));

  const seenInFile = new Set<string>();
  return rows.map((r) => {
    const email = normalizeEmail(r.email);
    if (!email) return { ...r, email: null, verdict: "invalid", reason: "Email sai định dạng" };
    if (suppressed.has(email))
      return { ...r, email, verdict: "suppressed", reason: "Email đang bị chặn (bounce/complaint)" };
    if (existing.has(email) || seenInFile.has(email))
      return { ...r, email, verdict: "duplicate", reason: "Đã có trong danh sách" };
    seenInFile.add(email);
    return { ...r, email, verdict: "new" };
  });
}

/**
 * POST /api/contacts/import — body { rows: [{email, company, phone, region}], dryRun?: boolean }
 * dryRun=true → chỉ xem trước (mới / trùng / sai / bị chặn), không ghi DB.
 * dryRun=false → chỉ import các dòng verdict = new.
 */
export async function POST(req: NextRequest) {
  await ensureMigrated();
  const db = getDb();
  const body = (await req.json().catch(() => ({}))) as {
    rows?: ImportRow[];
    dryRun?: boolean;
  };
  const rows = Array.isArray(body.rows) ? body.rows : [];
  if (rows.length === 0) {
    return NextResponse.json({ error: "Không có dòng nào để import." }, { status: 400 });
  }
  if (rows.length > 5000) {
    return NextResponse.json(
      { error: "Mỗi lần import tối đa 5.000 dòng — chia nhỏ file CSV ra." },
      { status: 400 }
    );
  }
  const classified = await classify(rows);
  const summary = {
    total: classified.length,
    new: classified.filter((r) => r.verdict === "new").length,
    duplicate: classified.filter((r) => r.verdict === "duplicate").length,
    invalid: classified.filter((r) => r.verdict === "invalid").length,
    suppressed: classified.filter((r) => r.verdict === "suppressed").length,
  };
  if (body.dryRun) {
    return NextResponse.json({ summary, preview: classified.slice(0, 200) });
  }
  const toInsert = classified.filter((r) => r.verdict === "new");
  const now = vnNowIso();
  if (toInsert.length > 0) {
    await db.batch(
      toInsert.map((r) => ({
        sql: `INSERT OR IGNORE INTO contacts (email, company, phone, region, status, source, created_at, updated_at)
              VALUES (?, ?, ?, ?, 'pending', 'csv-upload', ?, ?)`,
        args: [
          r.email as string,
          (r.company ?? "").trim() || null,
          (r.phone ?? "").trim() || null,
          (r.region ?? "").trim() || null,
          now,
          now,
        ],
      }))
    );
  }
  return NextResponse.json({ summary, imported: toInsert.length });
}
