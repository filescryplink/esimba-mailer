# ESIMBA Mailer

Webapp gửi email mời đối tác cho ESIMBA Travel — thay thế việc gửi tay qua
Proton/Gmail BCC (tài khoản Proton `esimba.official@protonmail.com` đã bị khoá
ngày 2026-12-03 vì gửi bulk). Gửi qua **Resend API**, mỗi người nhận 1 email
riêng lẻ (không BCC), lưu dữ liệu trên **Turso**, chạy trên **Vercel**.

- **90 mail/ngày, 1 đợt lúc 08:00 giờ VN** (Lee chốt 2026-12-03) — dưới trần
  100/ngày của Resend Free, còn dư headroom.
- Xoay 5 mẫu email đã duyệt: 1 → 2 → 4 → 5 → 6 (không có mẫu 03).
- Bounce / complaint / unsubscribe tự động vào danh sách chặn, không bao giờ gửi lại.

## 1. Tạo GitHub repo (riêng tư)

```bash
cd esimba-mailer
git init
git add .
git commit -m "ESIMBA Mailer v1: Resend + Turso + Vercel"
gh repo create esimba-mailer --private --source=. --push
# (chưa có gh CLI thì tạo repo trống trên github.com rồi git remote add + push)
```

> ⚠️ **Không commit** file `.env*` thật và **không commit** file CSV chứa email
> khách hàng — `.gitignore` đã chặn sẵn (`*.csv`, `.env*`).

## 2. Tạo Turso database

```bash
turso db create esimba-mailer
turso db show esimba-mailer --url        # → TURSO_DATABASE_URL
turso db tokens create esimba-mailer     # → TURSO_AUTH_TOKEN
```

Bảng tự tạo khi app chạy lần đầu (`CREATE TABLE IF NOT EXISTS` + seed 5 mẫu).
Xem schema đầy đủ: `lib/db/schema.sql`.

## 3. Resend — verify domain + API key

1. Vào https://resend.com → **Domains** → **Add Domain** → nhập `esimba.online`.
2. Thêm các bản ghi DNS Resend yêu cầu vào nhà cung cấp DNS của esimba.online
   (SPF / DKIM / DMARC). Đợi trạng thái **Verified**.
   > Chưa verify thì chỉ gửi được tới email đăng ký tài khoản Resend — nhớ verify
   > trước khi gửi thật.
3. **API Keys** → **Create API Key** (quyền Sending access) → `RESEND_API_KEY`.
4. **Webhooks** → **Add Webhook**:
   - URL: `https://<domain-vercel-của-bạn>/api/webhooks/resend`
   - Events: `email.delivered`, `email.bounced`, `email.complained`, `email.unsubscribed`
   - Lấy **Signing Secret** (`whsec_…`) → `RESEND_WEBHOOK_SECRET`.
   - Webhook giúp app tự cập nhật trạng thái đã nhận / bounce và tự chặn email lỗi.
     Chưa cấu hình cũng chạy được (app log cảnh báo), nhưng nên cấu hình trước khi gửi thật.

## 4. Deploy lên Vercel

1. https://vercel.com → **Add New Project** → Import repo GitHub vừa tạo.
2. Framework: Next.js (tự nhận). **Environment Variables** — nhập đủ:
   - `RESEND_API_KEY`, `EMAIL_FROM` (`ESIMBA Travel <contact@esimba.online>`)
   - `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAILS`
     (`breaths.bale@gmail.com`) — xem mục 3b
   - `CRON_SECRET` (xem mục 5)
   - `RESEND_WEBHOOK_SECRET` (nếu đã tạo webhook)
   - `NEXT_PUBLIC_APP_URL` (URL Vercel sau deploy, vd `https://esimba-mailer.vercel.app`)
3. **Deploy**. Lần deploy đầu app tự tạo bảng + seed mẫu.

## 3b. Google OAuth — đăng nhập quản trị (breaths.bale@gmail.com)

Đăng nhập bằng tài khoản Google, **không dùng mật khẩu** nữa
(`ADMIN_PASSWORD` đã bỏ từ 2026-12-03). Chỉ email trong `ADMIN_EMAILS`
(mặc định duy nhất `breaths.bale@gmail.com`) mới vào được; tài khoản
Google khác đăng nhập xong cũng bị chặn ở màn hình đăng nhập.

1. Mở https://console.cloud.google.com → chọn/tạo project → **APIs & Services**
   → **OAuth consent screen** → User Type **External** → điền tên app
   (ESIMBA Mailer), email hỗ trợ → **Audience** → thêm
   `breaths.bale@gmail.com` vào **Test users** (khi app chưa publish, chỉ
   test user mới đăng nhập được) → Save.
2. **Credentials** → **Create Credentials** → **OAuth client ID** →
   Application type **Web application** → tên `ESIMBA Mailer`.
3. **Authorized redirect URIs** → Add URI, dán đúng chuỗi này:
   `https://esimba-mailer.vercel.app/api/auth/google/callback`
   (chạy local thì thêm `http://localhost:3000/api/auth/google/callback`
   và đặt `GOOGLE_REDIRECT_URI` tương ứng).
4. **Create** → copy **Client ID** → `GOOGLE_CLIENT_ID`,
   **Client secret** → `GOOGLE_CLIENT_SECRET`.
5. Nhập 2 biến + `ADMIN_EMAILS=breaths.bale@gmail.com` vào Vercel
   (Project → Settings → Environment Variables) rồi **Redeploy**.

## 5. Cron — gửi tự động 08:00 giờ VN

`vercel.json` đã có **1 cron duy nhất**: `0 1 * * *` (01:00 UTC = 08:00 VN),
gọi `/api/cron/daily-send`.

- **Gói Vercel Hobby chỉ cho phép 1 cron chạy 1 lần/ngày** — đó là lý do chỉ có
  1 cron. Đừng thêm cron 11:00 / 14:00 vào `vercel.json`, Vercel sẽ báo lỗi deploy.
- Vercel tự sinh biến `CRON_SECRET` và gửi kèm header
  `Authorization: Bearer <CRON_SECRET>` khi gọi cron. **Đặt biến `CRON_SECRET`
  trong Vercel trùng giá trị đó** (Vercel → Project → Settings → Environment
  Variables → `CRON_SECRET` — giá trị xem tại Settings → Cron Jobs, hoặc đặt
  chuỗi riêng rồi gọi cron từ ngoài kèm `?secret=...`).
- Muốn gửi thêm đợt trong ngày (vd 11:00, 14:00) thì có 2 cách:
  1. Nâng **Vercel Pro** (cho nhiều cron/ngày), rồi thêm schedule vào `vercel.json`.
  2. Dùng dịch vụ cron ngoài miễn phí (vd cron-job.org) gọi
     `POST https://<domain>/api/send-now` — **nhưng** endpoint này cần cookie
     admin nên không gọi trực tiếp được; cách thực tế là bấm nút **“Gửi ngay 1 đợt”**
     trên Dashboard, hoặc gọi `/api/cron/daily-send?secret=<CRON_SECRET>` từ cron ngoài.

## 6. Nạp danh sách liên hệ lần đầu (chạy local, 1 lần)

Danh sách Trang Vàng 1.956 công ty **không nằm trong repo**. Chạy seed trên máy local:

```bash
cp .env.example .env.local   # điền TURSO_DATABASE_URL + TURSO_AUTH_TOKEN thật
npm install
npm run seed:local
```

Script đọc (mặc định):
- `~/workspace/esimba-leads/trangvang-clean.csv` — toàn bộ liên hệ
- `~/workspace/custom-skills/esimba_daily_email_outreach/state.json` — 23 email đã gửi
  thật (→ `sent`), 14 email bounce (→ suppression)
- `~/workspace/esimba-leads/trangvang-bad-emails.csv` — 14 email lỗi

33 email trong đợt 03/12 bị Proton chặn (chưa gửi) giữ nguyên `pending` để gửi lại
bằng Resend. Sau đó vào web: **Chiến dịch → Kích hoạt** chiến dịch “Mời đối tác
ESIMBA — đợt 1” (đã tạo sẵn, draft, 90/ngày).

> Kết quả seed thực tế (đã kiểm chứng 2026-12-03): 1.956 dòng CSV → **1.932 liên hệ**
> (1.909 pending + 23 sent). 22 ô email chứa 2 địa chỉ (ngăn bằng `,`/`/`) được tách
> thành từng email riêng; chỉ 6 dòng thật sự không có email hợp lệ (ghi tên miền
> không có `@`,…). 14 email lỗi **không còn nằm trong file CSV sạch** (đã bị loại
> từ trước) nhưng vẫn được đưa vào **suppressions** (14) để không bao giờ import/gửi
> lại nếu chúng xuất hiện trong file CSV khác.

Về sau nạp thêm danh sách mới bằng **tải CSV lên ở trang Liên hệ** (xem trước
mới/trùng/sai/bị chặn trước khi import).

## 7. Kiểm tra trước khi gửi thật

1. Đăng nhập bằng Google (tài khoản breaths.bale@gmail.com).
2. Dashboard → **Gửi thử mẫu 1** tới email của chính mình → kiểm tra hộp thư
   (cả Spam). Gửi thử vẫn tính vào giới hạn ngày.
3. Kích hoạt chiến dịch ở trang **Chiến dịch**.
4. Bấm **“Gửi ngay 1 đợt”** để gửi thử vài mail, xem log ở Dashboard.
5. Từ hôm sau, cron tự gửi lúc 08:00 giờ VN, tối đa 90 mail/ngày.

## 8. Vận hành hàng ngày

| Việc | Cách làm |
|---|---|
| Xem đã gửi bao nhiêu hôm nay | Dashboard — “Hôm nay (giờ VN): đã gửi X/90” |
| Tạm dừng / tiếp tục | Dashboard — nút “Tạm dừng gửi” / “Tiếp tục gửi” |
| Gửi thêm 1 đợt trong ngày | Dashboard — “Gửi ngay 1 đợt” (tới hết giới hạn ngày) |
| Nạp danh sách mới | Liên hệ → Tải lên CSV (xem trước rồi mới import) |
| Đổi nội dung mail | Mẫu email → Sửa (giữ đúng nội dung đã duyệt: không % hoa hồng cố định, không “eSIM đầu tiên miễn phí”) |
| Đổi giới hạn/ngày | Dashboard — ô “Giới hạn/ngày” (10–100) |

## 9. Khi gặp sự cố

- **Resend trả 429 (rate limit):** đợt gửi dừng ngay, mail còn lại để đợt sau.
  Không bấm gửi lại liên tục.
- **401/403 từ Resend:** kiểm tra `RESEND_API_KEY` và `EMAIL_FROM` (domain đã
  verify chưa). App dừng đợt gửi để không đốt quota.
- **Bounce tăng đột ngột:** xem trang Liên hệ → “Xem danh sách chặn”. Email bounce
  đã tự chặn, không gửi lại. Kiểm tra lại nội dung mail / domain có bị đánh dấu spam không.
- **Cron không chạy:** Vercel → Project → Cron Jobs xem log; kiểm tra `CRON_SECRET`
  khớp chưa. Cron chỉ chạy trên domain production, không chạy ở Preview deployment.
- **Hết 3.000 mail/tháng (Resend Free):** Resend chặn gửi. Nâng gói Resend hoặc
  đợi sang tháng sau. Theo dõi tại https://resend.com → Usage.
- **Hết 1.956 liên hệ:** nạp thêm danh sách mới bằng CSV, hoặc tạo chiến dịch mới.

## 10. Chạy local (phát triển)

```bash
npm install
cp .env.example .env.local   # điền biến thật
npm run dev                  # http://localhost:3000
npm run build                # kiểm tra build trước khi push
npx tsc --noEmit             # kiểm tra TypeScript
```

## Cấu trúc code

```
app/                    Trang + API routes (Next.js App Router)
  page.tsx              Dashboard
  login/                Đăng nhập admin
  contacts/             Liên hệ + upload CSV
  templates/            Mẫu email
  campaigns/            Chiến dịch
  api/
    auth/               Đăng nhập Google OAuth (chỉ ADMIN_EMAILS) / đăng xuất
                        (cookie httpOnly, ký HMAC bằng GOOGLE_CLIENT_SECRET)
    contacts/           List / thêm tay / import CSV (preview + import)
    templates/          Sửa mẫu, bật/tắt vòng xoay
    campaigns/          Tạo / kích hoạt / tạm dừng
    settings/           daily_limit + paused
    send-now/           Gửi tay 1 đợt (admin)
    send-test/          Gửi thử 1 mail
    cron/daily-send/    Cron 08:00 VN (bảo vệ bằng CRON_SECRET)
    webhooks/resend/    Nhận event Resend (verify chữ ký Svix)
lib/
  db/client.ts          Turso client + migrate + settings + daily counter
  db/schema.sql         Schema đầy đủ
  templates-seed.json   5 mẫu email đã duyệt (01, 02, 04, 05, 06)
  auth.ts               Session cookie (HMAC-SHA256, httpOnly) + state OAuth
  google.ts             Google OAuth: auth URL, đổi code, userinfo, allowlist
  resend.ts             Gửi mail qua Resend API (fetch thuần)
  send-engine.ts        Engine gửi: pending-only, 1,5s/mail, dừng khi 429,
                        daily cap, xoay mẫu
  webhook.ts            Verify chữ ký Svix
  utils.ts              Chuẩn hoá email, parse CSV
scripts/
  seed-from-local.mjs   Nạp danh sách Trang Vàng lần đầu (đọc file local)
```
