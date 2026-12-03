/**
 * Gửi email qua Resend API — dùng fetch thuần (không cần SDK),
 * theo đúng pattern đã kiểm chứng trong esimba-app (api/_utils/email.js).
 * Resend Free: 3.000 mail/tháng, 100 mail/ngày.
 */

export interface ResendSendResult {
  ok: boolean;
  id?: string; // message id Resend trả về, vd "re_..."
  status: number;
  rateLimited: boolean;
  error?: string;
}

export async function sendViaResend(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}): Promise<ResendSendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    return {
      ok: false,
      status: 0,
      rateLimited: false,
      error: "Thiếu RESEND_API_KEY hoặc EMAIL_FROM — xem .env.example",
    };
  }

  let res: Response;
  try {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      // Timeout 20s — tránh treo cả đợt gửi khi mạng tới Resend chậm
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        from,
        to: [opts.to],
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
        ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
      }),
    });
  } catch (e) {
    return {
      ok: false,
      status: 0,
      rateLimited: false,
      error: `Không kết nối được Resend: ${e instanceof Error ? e.message : "lỗi mạng"}`,
    };
  }

  const data = (await res.json().catch(() => ({}))) as {
    id?: string;
    message?: string;
  };

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      rateLimited: res.status === 429,
      error: data.message || `Resend trả về HTTP ${res.status}`,
    };
  }
  return { ok: true, id: data.id, status: res.status, rateLimited: false };
}
