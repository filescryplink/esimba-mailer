import { NextRequest, NextResponse } from "next/server";
import { ensureMigrated, getDb, vnNowIso } from "@/lib/db/client";
import { verifySvixSignature } from "@/lib/webhook";
import { normalizeEmail } from "@/lib/utils";

export const dynamic = "force-dynamic";

/**
 * POST /api/webhooks/resend — nhận event từ Resend.
 * Events xử lý: email.delivered, email.bounced, email.complained,
 * email.unsubscribed (+ email.delivery_delayed chỉ ghi log).
 *
 * Verify chữ ký Svix khi có RESEND_WEBHOOK_SECRET.
 * Nếu chưa cấu hình secret: vẫn nhận event nhưng log cảnh báo
 * (để Lee test nhanh lúc đầu; nên cấu hình secret trước khi chạy thật).
 */

const EVENT_TO_CONTACT_STATUS: Record<string, string> = {
  "email.delivered": "delivered",
  "email.bounced": "bounced",
  "email.complained": "complained",
  "email.unsubscribed": "unsubscribed",
};

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const check = verifySvixSignature({
    secret: process.env.RESEND_WEBHOOK_SECRET,
    svixId: req.headers.get("svix-id"),
    svixTimestamp: req.headers.get("svix-timestamp"),
    svixSignature: req.headers.get("svix-signature"),
    rawBody,
  });
  if (!check.verified) {
    if (check.reason === "no-secret") {
      console.warn(
        "[webhook/resend] RESEND_WEBHOOK_SECRET chưa cấu hình — nhận event KHÔNG verify chữ ký."
      );
    } else {
      console.warn(`[webhook/resend] Chữ ký không hợp lệ: ${check.reason}`);
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
  }

  const event = JSON.parse(rawBody) as {
    type?: string;
    data?: { email_id?: string; to?: string[]; from?: string };
  };
  const type = event.type ?? "";
  const resendId = event.data?.email_id;
  const to = event.data?.to?.[0];
  const email = normalizeEmail(to);

  // Chỉ xử lý event đã biết; event khác (vd: email.sent, email.opened) thì bỏ qua.
  const contactStatus = EVENT_TO_CONTACT_STATUS[type];
  if (!contactStatus || !resendId) {
    return NextResponse.json({ ok: true, ignored: true, type });
  }

  await ensureMigrated();
  const db = getDb();
  const now = vnNowIso();

  // 1. Cập nhật dòng sends theo resend message id
  await db.execute({
    sql: "UPDATE sends SET status = ? WHERE resend_id = ?",
    args: [contactStatus, resendId],
  });

  // 2. Cập nhật contact (tìm theo resend_id trước, fallback theo email)
  const { rows: sendRows } = await db.execute({
    sql: "SELECT contact_id FROM sends WHERE resend_id = ? LIMIT 1",
    args: [resendId],
  });
  const contactId = sendRows[0]?.contact_id as number | null | undefined;
  if (contactId) {
    await db.execute({
      sql: "UPDATE contacts SET status = ?, updated_at = ? WHERE id = ?",
      args: [contactStatus, now, contactId],
    });
  } else if (email) {
    await db.execute({
      sql: "UPDATE contacts SET status = ?, updated_at = ? WHERE email = ?",
      args: [contactStatus, now, email],
    });
  }

  // 3. Bounce / complaint / unsubscribe → thêm vào suppression (không bao giờ gửi lại)
  if (email && ["bounced", "complained", "unsubscribed"].includes(contactStatus)) {
    await db.execute({
      sql: `INSERT OR IGNORE INTO suppressions (email, reason, detail, created_at)
            VALUES (?, ?, ?, ?)`,
      args: [email, contactStatus, `Resend event ${type} (${resendId})`, now],
    });
  }

  return NextResponse.json({ ok: true, type, email: email ?? null });
}
