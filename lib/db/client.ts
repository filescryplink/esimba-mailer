import { createClient, type Client } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";

let client: Client | null = null;

export function getDb(): Client {
  if (client) return client;
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url || !authToken) {
    throw new Error(
      "Thiếu TURSO_DATABASE_URL hoặc TURSO_AUTH_TOKEN — xem .env.example"
    );
  }
  client = createClient({ url, authToken });
  return client;
}

/** Ngày hiện tại theo giờ Việt Nam, dạng YYYY-MM-DD. */
export function vnToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/** Thời điểm hiện tại theo giờ VN, dạng ISO (YYYY-MM-DDTHH:mm:ss). */
export function vnNowIso(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:${get("second")}`;
}

/** Giờ hiện tại (HH:MM) theo giờ VN — dùng để kiểm tra khung giờ gửi. */
export function vnTimeHHMM(): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
}

let migrated = false;

/**
 * Tạo bảng nếu chưa có + seed mẫu email + cài đặt mặc định.
 * Gọi đầu mỗi API route / server action cần DB (idempotent, chỉ chạy 1 lần/process).
 */
export async function ensureMigrated(): Promise<void> {
  if (migrated) return;
  const db = getDb();
  const schemaPath = path.join(process.cwd(), "lib", "db", "schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf8");
  // Bỏ các dòng comment (-- ...) TRƯỚC khi tách statement, vì mỗi CREATE TABLE
  // có dòng comment đứng ngay trước nó (tách trước rồi lọc sẽ nuốt mất cả câu lệnh).
  const withoutComments = schema
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n");
  // libSQL không chạy nhiều statement trong 1 lần execute → tách theo ';'
  const statements = withoutComments
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s);
  await db.batch(statements.map((sql) => ({ sql, args: [] })));

  // Cài đặt mặc định (chỉ thêm khi chưa có)
  await db.execute({
    sql: `INSERT OR IGNORE INTO settings (key, value) VALUES
      ('daily_limit', '90'),
      ('paused', '0'),
      ('last_template_index', '0')`,
    args: [],
  });

  // Seed 5 mẫu email đã duyệt (chỉ thêm khi bảng còn trống)
  const { rows } = await db.execute("SELECT COUNT(*) AS n FROM templates");
  if (Number(rows[0]?.n ?? 0) === 0) {
    const seedPath = path.join(process.cwd(), "lib", "templates-seed.json");
    const templates = JSON.parse(fs.readFileSync(seedPath, "utf8")) as Array<{
      slug: string;
      name: string;
      subject: string;
      html_body: string;
      text_body: string;
      rotation_order: number;
      is_active: number;
    }>;
    await db.batch(
      templates.map((t) => ({
        sql: `INSERT INTO templates (slug, name, subject, html_body, text_body, rotation_order, is_active)
              VALUES (?, ?, ?, ?, ?, ?, ?)`,
        args: [
          t.slug,
          t.name,
          t.subject,
          t.html_body,
          t.text_body,
          t.rotation_order,
          t.is_active,
        ],
      }))
    );
  }
  // Đổi tên ký trong mẫu đã seed: "Mr Ba" → "Lê Ba" (Lee chốt 2026-12-03).
  // Chạy lại cũng an toàn: REPLACE không còn gì để đổi thì giữ nguyên.
  await db.execute({
    sql: `UPDATE templates SET html_body = REPLACE(html_body, 'Mr Ba', 'Lê Ba'), text_body = REPLACE(text_body, 'Mr Ba', 'Lê Ba')`,
    args: [],
  });
  migrated = true;
}

export async function getSetting(key: string): Promise<string | null> {
  const db = getDb();
  const { rows } = await db.execute({
    sql: "SELECT value FROM settings WHERE key = ?",
    args: [key],
  });
  return rows[0] ? String(rows[0].value) : null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = getDb();
  await db.execute({
    sql: `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    args: [key, value, vnNowIso()],
  });
}

/** Số mail đã gửi thành công hôm nay (giờ VN). */
export async function getTodayCount(): Promise<number> {
  const db = getDb();
  const { rows } = await db.execute({
    sql: "SELECT count FROM daily_counters WHERE date = ?",
    args: [vnToday()],
  });
  return rows[0] ? Number(rows[0].count) : 0;
}

/** Tăng bộ đếm hôm nay thêm 1 (chỉ gọi khi Resend đã chấp nhận mail). */
export async function incrementTodayCount(): Promise<void> {
  const db = getDb();
  await db.execute({
    sql: `INSERT INTO daily_counters (date, count, updated_at) VALUES (?, 1, ?)
          ON CONFLICT(date) DO UPDATE SET count = count + 1, updated_at = excluded.updated_at`,
    args: [vnToday(), vnNowIso()],
  });
}
