import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Verify chữ ký webhook Resend (chuẩn Svix).
 * Header: svix-id, svix-timestamp, svix-signature ("v1,<base64-hmac>").
 * Chuỗi ký: "<svix-id>.<svix-timestamp>.<raw-body>".
 * Secret có dạng "whsec_<base64>" — phần sau whsec_ là secret thật (base64).
 * Trả về true nếu hợp lệ; nếu chưa cấu hình RESEND_WEBHOOK_SECRET thì
 * trả về { verified: false, reason: "no-secret" } để route tự quyết định
 * (mặc định: vẫn nhận event nhưng log cảnh báo — xem route handler).
 */
export function verifySvixSignature(opts: {
  secret: string | undefined;
  svixId: string | null;
  svixTimestamp: string | null;
  svixSignature: string | null;
  rawBody: string;
}): { verified: boolean; reason?: string } {
  const { secret, svixId, svixTimestamp, svixSignature, rawBody } = opts;
  if (!secret) return { verified: false, reason: "no-secret" };
  if (!svixId || !svixTimestamp || !svixSignature) {
    return { verified: false, reason: "missing-headers" };
  }
  // Chống replay: timestamp quá 5 phút thì từ chối
  const ts = Number(svixTimestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > 5 * 60) {
    return { verified: false, reason: "stale-timestamp" };
  }
  const keyB64 = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  const key = Buffer.from(keyB64, "base64");
  const signed = `${svixId}.${svixTimestamp}.${rawBody}`;
  const expected = createHmac("sha256", key).update(signed).digest("base64");
  const signatures = svixSignature.split(" ").map((s) => s.replace(/^v1,/, ""));
  for (const sig of signatures) {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length === b.length && timingSafeEqual(a, b)) {
      return { verified: true };
    }
  }
  return { verified: false, reason: "bad-signature" };
}
