import {
  ensureMigrated,
  getDb,
  getSetting,
  getTodayCount,
  incrementTodayCount,
  setSetting,
  vnNowIso,
  vnTimeHHMM,
} from "./db/client";
import { sendViaResend } from "./resend";
import { sleep } from "./utils";

export const SEND_DELAY_MS = 1500; // nghỉ 1,5 giây giữa 2 mail — tránh bị Resend rate-limit

interface CampaignRow {
  id: number;
  daily_limit: number;
  rotation_enabled: number;
  window_start: string;
  window_end: string;
  status: string;
}

export interface BatchResult {
  attempted: number;
  succeeded: number;
  failed: number;
  rateLimited: boolean;
  stoppedReason: string | null;
  details: Array<{ email: string; ok: boolean; error?: string }>;
}

interface TemplateRow {
  id: number;
  slug: string;
  subject: string;
  html_body: string;
  text_body: string;
}

/** Lấy mẫu tiếp theo trong vòng xoay 1→2→4→5→6 (chỉ mẫu đang active). */
async function nextTemplate(rotationEnabled: boolean): Promise<TemplateRow | null> {
  const db = getDb();
  const { rows } = await db.execute(
    "SELECT id, slug, subject, html_body, text_body FROM templates WHERE is_active = 1 ORDER BY rotation_order ASC"
  );
  const templates = rows as unknown as TemplateRow[];
  if (templates.length === 0) return null;
  if (!rotationEnabled) return templates[0];
  const idxRaw = await getSetting("last_template_index");
  const idx = (Number(idxRaw ?? "0") + 1) % templates.length;
  await setSetting("last_template_index", String(idx));
  return templates[idx];
}

function withinWindow(start: string, end: string): boolean {
  const now = vnTimeHHMM();
  return now >= start && now <= end;
}

export interface RunBatchOptions {
  limit?: number; // số mail tối đa đợt này (mặc định = daily_limit còn lại)
  source: "cron" | "manual" | "test";
  ignoreWindow?: boolean; // gửi tay bỏ qua khung giờ
}

/**
 * Chạy 1 đợt gửi. Dùng chung cho /api/send-now và /api/cron/daily-send.
 *
 * Luật bất biến:
 * - Chỉ gửi cho contact status = 'pending' (KHÔNG gửi lại người đã gửi/bounce).
 * - Không gửi cho email trong bảng suppressions.
 * - Mỗi người nhận 1 email riêng lẻ (KHÔNG BCC).
 * - Dừng ngay khi Resend trả 429 hoặc hết daily limit.
 * - Chỉ tính vào daily counter khi Resend đã chấp nhận (trả về id).
 */
export async function runBatch(opts: RunBatchOptions): Promise<BatchResult> {
  await ensureMigrated();
  const db = getDb();
  const result: BatchResult = {
    attempted: 0,
    succeeded: 0,
    failed: 0,
    rateLimited: false,
    stoppedReason: null,
    details: [],
  };

  // 0. Tạm dừng toàn cục?
  if ((await getSetting("paused")) === "1") {
    result.stoppedReason = "Đã tạm dừng (paused = 1). Bật lại ở Dashboard.";
    return result;
  }

  // 1. Chiến dịch đang active
  const activeId = await getSetting("active_campaign_id");
  let campaign: CampaignRow | null = null;
  if (activeId) {
    const { rows } = await db.execute({
      sql: "SELECT * FROM campaigns WHERE id = ?",
      args: [Number(activeId)],
    });
    if (rows[0] && rows[0].status === "active") {
      campaign = rows[0] as unknown as CampaignRow;
    }
  }
  if (!campaign) {
    result.stoppedReason =
      "Chưa có chiến dịch nào đang chạy. Tạo và kích hoạt 1 chiến dịch ở trang Chiến dịch.";
    return result;
  }

  // 2. Khung giờ gửi (cron tuân thủ, gửi tay bỏ qua)
  if (!opts.ignoreWindow && !withinWindow(campaign.window_start, campaign.window_end)) {
    result.stoppedReason = `Ngoài khung giờ gửi ${campaign.window_start}–${campaign.window_end} (giờ VN).`;
    return result;
  }

  // 3. Daily limit: mặc định 90/ngày (Lee chốt), lấy min(daily_limit setting, campaign daily_limit)
  const globalLimit = Number((await getSetting("daily_limit")) ?? "90");
  const dailyLimit = Math.min(
    Math.max(10, Math.min(100, campaign.daily_limit || 90)),
    Math.max(10, Math.min(100, globalLimit || 90))
  );
  const sentToday = await getTodayCount();
  const remainingToday = dailyLimit - sentToday;
  if (remainingToday <= 0) {
    result.stoppedReason = `Đã đạt giới hạn ${dailyLimit} mail hôm nay (Resend Free tối đa 100/ngày).`;
    return result;
  }
  const limit = Math.min(opts.limit ?? remainingToday, remainingToday);

  // 4. Lấy contact pending cũ nhất, loại trừ suppression
  const { rows } = await db.execute({
    sql: `SELECT c.id, c.email, c.company FROM contacts c
          WHERE c.status = 'pending'
            AND NOT EXISTS (SELECT 1 FROM suppressions s WHERE s.email = c.email)
          ORDER BY c.id ASC LIMIT ?`,
    args: [limit],
  });
  const contacts = rows as unknown as Array<{
    id: number;
    email: string;
    company: string | null;
  }>;
  if (contacts.length === 0) {
    result.stoppedReason = "Không còn liên hệ nào ở trạng thái chờ gửi.";
    return result;
  }

  // 5. Gửi từng mail, nghỉ 1,5s giữa các lần
  for (const contact of contacts) {
    const template = await nextTemplate(campaign.rotation_enabled === 1);
    if (!template) {
      result.stoppedReason = "Không có mẫu email nào đang active.";
      break;
    }
    result.attempted++;
    const send = await sendViaResend({
      to: contact.email,
      subject: template.subject,
      html: template.html_body,
      text: template.text_body,
    });
    const now = vnNowIso();

    if (send.ok) {
      await db.batch([
        {
          sql: `INSERT INTO sends (contact_id, campaign_id, template_id, resend_id, status, sent_at)
                VALUES (?, ?, ?, ?, 'sent', ?)`,
          args: [contact.id, campaign.id, template.id, send.id ?? null, now],
        },
        {
          sql: "UPDATE contacts SET status = 'sent', sent_at = ?, updated_at = ? WHERE id = ?",
          args: [now, now, contact.id],
        },
        {
          sql: "UPDATE campaigns SET sent_count = sent_count + 1, updated_at = ? WHERE id = ?",
          args: [now, campaign.id],
        },
      ]);
      await incrementTodayCount();
      result.succeeded++;
      result.details.push({ email: contact.email, ok: true });
    } else {
      await db.execute({
        sql: `INSERT INTO sends (contact_id, campaign_id, template_id, status, error, sent_at)
              VALUES (?, ?, ?, 'failed', ?, ?)`,
        args: [contact.id, campaign.id, template.id, send.error ?? "Lỗi không rõ", now],
      });
      result.failed++;
      result.details.push({ email: contact.email, ok: false, error: send.error });
      if (send.rateLimited) {
        result.rateLimited = true;
        result.stoppedReason =
          "Resend trả về 429 (rate limit) — đã dừng đợt gửi ngay lập tức, các mail còn lại để đợt sau.";
        break;
      }
      // Lỗi khác (vd: API key sai, from chưa verify): dừng luôn để không đốt quota
      if (send.status === 401 || send.status === 403) {
        result.stoppedReason = `Resend từ chối xác thực (${send.status}): ${send.error}. Kiểm tra RESEND_API_KEY / EMAIL_FROM.`;
        break;
      }
    }

    if (result.succeeded + result.failed < contacts.length) {
      await sleep(SEND_DELAY_MS);
    }
  }

  return result;
}

/** Gửi thử 1 mail (mẫu 1) tới 1 địa chỉ — vẫn tính vào daily cap và ghi log. */
export async function sendTest(to: string): Promise<{ ok: boolean; error?: string; resendId?: string }> {
  await ensureMigrated();
  const db = getDb();
  if ((await getSetting("paused")) === "1") {
    return { ok: false, error: "Đang tạm dừng (paused = 1)." };
  }
  const dailyLimit = Number((await getSetting("daily_limit")) ?? "90");
  if ((await getTodayCount()) >= dailyLimit) {
    return { ok: false, error: `Đã đạt giới hạn ${dailyLimit} mail hôm nay.` };
  }
  const { rows } = await db.execute({
    sql: "SELECT * FROM templates WHERE slug = 'template-01' LIMIT 1",
    args: [],
  });
  const t = rows[0] as unknown as TemplateRow | undefined;
  if (!t) return { ok: false, error: "Không tìm thấy template-01." };
  const send = await sendViaResend({
    to,
    subject: `[TEST] ${t.subject}`,
    html: t.html_body,
    text: t.text_body,
  });
  if (!send.ok) return { ok: false, error: send.error };
  const now = vnNowIso();
  const activeId = await getSetting("active_campaign_id");
  await db.execute({
    sql: `INSERT INTO sends (contact_id, campaign_id, template_id, resend_id, status, sent_at)
          VALUES (NULL, ?, ?, ?, 'sent', ?)`,
    args: [activeId ? Number(activeId) : null, t.id, send.id ?? null, now],
  });
  await incrementTodayCount();
  return { ok: true, resendId: send.id };
}
