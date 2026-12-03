#!/usr/bin/env node
/**
 * Seed danh sách liên hệ ban đầu vào Turso — CHẠY 1 LẦN TRÊN MÁY LOCAL.
 *
 * Đọc file CSV thật trên máy (KHÔNG commit vào repo):
 *   node scripts/seed-from-local.mjs \
 *     --csv ~/workspace/esimba-leads/trangvang-clean.csv \
 *     --state ~/workspace/custom-skills/esimba_daily_email_outreach/state.json \
 *     --bad ~/workspace/esimba-leads/trangvang-bad-emails.csv
 *
 * Hành vi:
 * - Import toàn bộ contact trong CSV (pending).
 * - 23 email đã gửi thật (status "Đã gửi" trong state.json) → status 'sent'.
 * - 14 email bounce/invalid (state.json + trangvang-bad-emails.csv) → status 'bounced'
 *   + thêm vào bảng suppressions (không bao giờ gửi lại).
 * - 33 email trong state.json nhưng chưa gửi (BCC bị chặn) → giữ 'pending'.
 * - Tạo 1 chiến dịch mặc định "Mời đối tác ESIMBA — đợt 1" (draft, 90/ngày).
 * - Seed 5 mẫu email từ lib/templates-seed.json (nếu bảng templates còn trống).
 *
 * Cần biến TURSO_DATABASE_URL + TURSO_AUTH_TOKEN trong .env.local (đọc tự động).
 * Chạy lại nhiều lần cũng an toàn (INSERT OR IGNORE / upsert theo email).
 */
import { createClient } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

// --- đọc .env.local thủ công (không cần dependency dotenv) ---
for (const envFile of [".env.local", ".env"]) {
  const p = path.join(ROOT, envFile);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const CSV_PATH = arg("--csv", path.join(process.env.HOME ?? "", "workspace/esimba-leads/trangvang-clean.csv"));
const STATE_PATH = arg("--state", path.join(process.env.HOME ?? "", "workspace/custom-skills/esimba_daily_email_outreach/state.json"));
const BAD_PATH = arg("--bad", path.join(process.env.HOME ?? "", "workspace/esimba-leads/trangvang-bad-emails.csv"));

const normalizeEmail = (raw) => {
  if (!raw) return null;
  const e = String(raw).trim().toLowerCase().replace(/\s+/g, "");
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 254 ? e : null;
};

// Tách ô chứa nhiều email (",", "/", ";", <br>) — đồng bộ với lib/utils.ts
const extractEmails = (cell) => {
  if (!cell) return [];
  const cleaned = String(cell).replace(/&lt;br&gt;|&gt;|<br\s*\/?>/gi, ",").replace(/^'+/, "").trim();
  const out = [];
  for (const p of cleaned.split(/[,;/\n]+/)) {
    const e = normalizeEmail(p);
    if (e && !out.includes(e)) out.push(e);
  }
  return out;
};

// Parser CSV tối giản (hỗ trợ "..." có dấu phẩy bên trong)
function parseCsv(text) {
  const rows = [];
  let row = [], field = "", inQ = false;
  const clean = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQ) {
      if (ch === '"') { if (clean[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field !== "" || row.length) { row.push(field); if (row.some((c) => c.trim() !== "")) rows.push(row); }
  return rows;
}

async function main() {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url || !authToken) {
    console.error("Thiếu TURSO_DATABASE_URL / TURSO_AUTH_TOKEN trong .env.local");
    process.exit(1);
  }
  const db = createClient({ url, authToken });

  // 1. Tạo bảng từ schema.sql (bỏ dòng comment trước khi tách statement)
  const schema = fs.readFileSync(path.join(ROOT, "lib/db/schema.sql"), "utf8");
  const withoutComments = schema.split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");
  const stmts = withoutComments.split(";").map((s) => s.trim()).filter(Boolean);
  await db.batch(stmts.map((sql) => ({ sql, args: [] })));
  console.log(`Đã tạo bảng (${stmts.length} statements)`);

  // 2. Seed templates
  const tplCount = await db.execute("SELECT COUNT(*) AS n FROM templates");
  if (Number(tplCount.rows[0].n) === 0) {
    const templates = JSON.parse(fs.readFileSync(path.join(ROOT, "lib/templates-seed.json"), "utf8"));
    await db.batch(templates.map((t) => ({
      sql: "INSERT INTO templates (slug, name, subject, html_body, text_body, rotation_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)",
      args: [t.slug, t.name, t.subject, t.html_body, t.text_body, t.rotation_order, t.is_active],
    })));
    console.log(`Đã seed ${templates.length} mẫu email`);
  }

  // 3. Đọc state.json: đã gửi / bounce
  const sent = new Set();
  const bounced = new Map(); // email -> lý do
  if (fs.existsSync(STATE_PATH)) {
    const state = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
    for (const e of state.sent ?? []) {
      const email = normalizeEmail(e.email);
      if (!email) continue;
      if ((e.status ?? "").startsWith("Đã gửi")) sent.add(email);
      else if ((e.status ?? "").includes("Lỗi") || (e.status ?? "").includes("bounce")) {
        bounced.set(email, e.status);
      }
    }
  }
  if (fs.existsSync(BAD_PATH)) {
    const badRows = parseCsv(fs.readFileSync(BAD_PATH, "utf8"));
    const header = badRows[0].map((h) => h.trim().toLowerCase());
    const emailIdx = header.indexOf("email");
    const reasonIdx = header.indexOf("lý do lỗi");
    for (const r of badRows.slice(1)) {
      const email = normalizeEmail(r[emailIdx]);
      if (email && !bounced.has(email)) bounced.set(email, r[reasonIdx] ?? "Bounce 2026-12-03");
    }
  }
  console.log(`state.json: đã gửi ${sent.size}, bounce ${bounced.size}`);

  // 4. Import CSV chính
  const csvRows = parseCsv(fs.readFileSync(CSV_PATH, "utf8"));
  const header = csvRows[0].map((h) => h.trim().toLowerCase());
  const ci = {
    email: header.indexOf("email"),
    company: header.findIndex((h) => h === "tên" || h === "company" || h === "name"),
    phone: header.findIndex((h) => h.includes("điện thoại") || h === "phone"),
    region: header.findIndex((h) => h === "khu vực" || h === "region"),
  };
  const now = new Date().toISOString().slice(0, 19).replace("T", " ");
  let inserted = 0, skippedDup = 0, skippedInvalid = 0;
  const BATCH = 100;
  let batch = [];
  const flush = async () => {
    if (batch.length) await db.batch(batch);
    batch = [];
  };
  for (const r of csvRows.slice(1)) {
    const emails = extractEmails(r[ci.email]);
    if (emails.length === 0) { skippedInvalid++; continue; }
    for (const email of emails) {
      const status = bounced.has(email) ? "bounced" : sent.has(email) ? "sent" : "pending";
      batch.push({
        sql: `INSERT OR IGNORE INTO contacts (email, company, phone, region, status, source, created_at, updated_at, sent_at)
              VALUES (?, ?, ?, ?, ?, 'seed-local', ?, ?, ?)`,
        args: [
          email,
          (r[ci.company] ?? "").trim() || null,
          (r[ci.phone] ?? "").trim() || null,
          (r[ci.region] ?? "").trim() || null,
          status, now, now,
          status === "sent" ? "2026-12-03T09:00:00" : null,
        ],
      });
      inserted++;
      if (batch.length >= BATCH) await flush();
    }
  }
  await flush();
  // Đếm thực tế (INSERT OR IGNORE có thể bỏ qua trùng)
  const total = await db.execute("SELECT COUNT(*) AS n FROM contacts");
  const pending = await db.execute("SELECT COUNT(*) AS n FROM contacts WHERE status='pending'");
  const sentN = await db.execute("SELECT COUNT(*) AS n FROM contacts WHERE status='sent'");
  const bouncedN = await db.execute("SELECT COUNT(*) AS n FROM contacts WHERE status='bounced'");

  // 5. Suppressions cho bounce
  await db.batch([...bounced.entries()].map(([email, detail]) => ({
    sql: "INSERT OR IGNORE INTO suppressions (email, reason, detail, created_at) VALUES (?, 'bounced', ?, ?)",
    args: [email, String(detail).slice(0, 200), now],
  })));

  // 6. Chiến dịch mặc định (draft — Lee kích hoạt trên web khi sẵn sàng)
  const camp = await db.execute("SELECT COUNT(*) AS n FROM campaigns");
  if (Number(camp.rows[0].n) === 0) {
    await db.execute({
      sql: `INSERT INTO campaigns (name, status, daily_limit, rotation_enabled, window_start, window_end, total_target, created_at, updated_at)
            VALUES ('Mời đối tác ESIMBA — đợt 1', 'draft', 90, 1, '08:00', '20:00', ?, ?, ?)`,
      args: [Number(pending.rows[0].n), now, now],
    });
    console.log("Đã tạo chiến dịch mặc định (draft, 90/ngày)");
  }

  console.log(`Xong: tổng contacts=${total.rows[0].n} (pending=${pending.rows[0].n}, sent=${sentN.rows[0].n}, bounced=${bouncedN.rows[0].n}), dòng CSV xử lý=${inserted}, sai định dạng=${skippedInvalid}`);
  console.log("Tiếp theo: vào web → Chiến dịch → Kích hoạt, rồi gửi thử 1 mail ở Dashboard.");
}

main().catch((e) => { console.error(e); process.exit(1); });
