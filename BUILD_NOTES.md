# BUILD NOTES — ESIMBA Mailer v1 (2026-12-03)

## Đã xây xong

Webapp Next.js 15 + TypeScript + Tailwind 4, Vercel Serverless + Turso (libSQL),
gửi qua Resend API (fetch thuần, theo đúng pattern đã kiểm chứng trong esimba-app).
Chưa push GitHub, chưa deploy — chỉ build + verify local.

### Tính năng
- **Auth admin**: 1 mật khẩu (`ADMIN_PASSWORD`), session cookie httpOnly ký HMAC-SHA256,
  middleware chặn mọi trang/API trừ `/login`, `/api/cron/*`, `/api/webhooks/*`.
- **Dashboard**: tổng/chờ gửi/đã gửi/bounce/bị chặn, đã gửi hôm nay / giới hạn 90,
  chiến dịch đang chạy + tiến độ, 10 liên hệ tiếp theo, 20 lần gửi gần nhất,
  nút tạm dừng/tiếp tục, đổi daily limit (10–100), gửi ngay 1 đợt, gửi thử.
- **Liên hệ**: upload CSV (cột email/company/phone/region, chấp nhận nhiều biến thể
  tên cột), xem trước mới/trùng/sai/bị chặn rồi mới import; chuẩn hoá email
  lowercase+trim; dedupe theo DB; thêm tay; lọc theo trạng thái + tìm kiếm;
  xem danh sách chặn.
- **Mẫu email**: seed 5 mẫu thật từ `esimba_daily_email_outreach` (01, 02, 04, 05, 06 —
  không có 03), sửa tiêu đề/nội dung, xem trước, bật/tắt vòng xoay.
- **Chiến dịch**: tạo (daily limit mặc định 90, xoay mẫu bật, khung 08:00–20:00 VN),
  kích hoạt (chỉ 1 active), tạm dừng, tiến độ sent/total.
- **Sending engine** (`lib/send-engine.ts`): chỉ gửi contact `pending`, loại trừ
  suppression, 1 email riêng lẻ/người (không BCC), nghỉ 1,5s giữa các mail,
  dừng ngay khi Resend 429 hoặc 401/403, daily cap qua `daily_counters`
  (chỉ đếm khi Resend đã chấp nhận), xoay mẫu 1→2→4→5→6, ghi log `sends`
  kèm resend message id + template + timestamp.
- **Cron**: `vercel.json` có **1 cron duy nhất** `0 1 * * *` = 08:00 VN, bảo vệ bằng
  `CRON_SECRET` (header Bearer hoặc `?secret=`).
- **Webhook Resend**: verify chữ ký Svix (HMAC-SHA256, chống replay 5 phút),
  xử lý delivered/bounced/complained/unsubscribed → cập nhật contact + sends,
  bounce/complaint/unsub tự vào suppressions. Nếu chưa cấu hình
  `RESEND_WEBHOOK_SECRET` thì vẫn nhận event nhưng log cảnh báo.
- **Seed script** `scripts/seed-from-local.mjs`: đọc file local (CSV Trang Vàng +
  state.json + bad-emails.csv), import với trạng thái đúng
  (23 sent, 14 suppressions, còn lại pending), tạo chiến dịch mặc định.
  Đã kiểm chứng trên dữ liệu thật: 1.956 dòng CSV → **1.932 liên hệ**
  (1.909 pending + 23 sent, 14 suppressions, 6 dòng không có email hợp lệ).
  Ô email chứa 2 địa chỉ (ngăn `,`/`/`) được tách thành 2 liên hệ riêng.
  Không commit email thật vào repo (`.gitignore` chặn `*.csv`, `.env*`).

### Số liệu đã đối chiếu với dữ liệu thật (2026-12-03)
- `state.json` có 70 dòng nhưng chỉ **23 email thực sự đã gửi** (2 Proton riêng lẻ +
  21 Gmail BCC) — con số "32" trong task là chưa chính xác, đã dùng 23 theo dữ liệu.
- **14 bounce/invalid** (5 Proton "provider does not exist" + 9 Gmail bounce),
  khớp 100% với `trangvang-bad-emails.csv`. Lưu ý: 14 email này **không còn nằm
  trong file CSV sạch** (đã bị loại từ trước) nên sau seed chúng chỉ có trong
  bảng `suppressions` (14), không có contact nào mang status `bounced` — đúng
  thiết kế (suppression chặn cả import sau này).
- **33 email** trong đợt 03/12 bị Proton chặn BCC → giữ `pending` để gửi lại bằng Resend.
- **22 ô email** trong CSV chứa 2 địa chỉ (vd `"a@x.com, b@y.com"`) — app và seed
  script đều tách thành từng email riêng; chỉ 6 dòng thật sự không có email hợp lệ.

### Đã verify
- `npm install` thành công.
- `npx tsc --noEmit`: sạch (0 lỗi).
- `npm run build`: PASS; `npx tsc --noEmit`: sạch (0 lỗi).
- Smoke test runtime (production build + Turso file local, không chạm external):
  login 200, dashboard không-auth redirect 307, cron không secret 401,
  templates seed đủ 5 mẫu (01/02/04/05/06), settings daily_limit=90,
  import CSV dry-run phân loại đúng mới/trùng/sai + chuẩn hoá email,
  dedupe khi import lại, tạo + kích hoạt chiến dịch, send-now với key Resend
  sai → dừng sạch với lỗi 401 (không crash), webhook `email.bounced` →
  contact thành `bounced` + thêm suppression, 4 trang đều 200.
- Seed script chạy thật trên dữ liệu Trang Vàng: 1.932 contacts, 14 suppressions,
  5 templates, 1 chiến dịch draft (xem chi tiết ở trên).
- Đã sửa 2 bug phát hiện khi test: (1) migrate nuốt mất `CREATE TABLE` vì dòng
  comment `--` đứng trước câu lệnh; (2) `node:crypto` không dùng được trong
  middleware Edge → chuyển auth sang Web Crypto async. Thêm timeout 20s cho
  fetch Resend để đợt gửi không treo khi mạng chậm.

## Còn cần Lee làm (theo README.md)
1. Tạo repo GitHub **riêng tư** `esimba-mailer`, push code.
2. Tạo Turso DB `esimba-mailer`, lấy URL + token.
3. Resend: verify domain `esimba.online` (thêm DNS SPF/DKIM/DMARC), tạo API key,
   tạo webhook → lấy `RESEND_WEBHOOK_SECRET`.
4. Import repo vào Vercel, nhập đủ biến môi trường (xem `.env.example`).
5. Chạy `npm run seed:local` trên máy local để nạp 1.956 liên hệ (1 lần).
6. Đăng nhập → gửi thử 1 mail tới chính mình → kích hoạt chiến dịch → để cron
   tự chạy 08:00 VN.

## Câu hỏi mở (không chặn deploy)
- `EMAIL_FROM` dùng `contact@esimba.online` (như README) — Lee xác nhận đây có phải
  địa chỉ gửi chính thức không, hay muốn dùng địa chỉ khác thuộc domain đã verify.
- Gửi 3 đợt/ngày (08:00/11:00/14:00 như quy trình cũ) hiện **không làm được trên
  Vercel Hobby** (chỉ 1 cron/ngày). Lee chọn: (a) giữ 1 đợt 90 mail lúc 08:00,
  (b) nâng Vercel Pro, hay (c) bấm “Gửi ngay” tay thêm các đợt trong ngày.
- Webhook Resend: sau khi deploy, nhớ tạo webhook trên Resend trỏ về
  `/api/webhooks/resend` để bounce tự cập nhật (nếu không, bounce chỉ biết khi
  Lee kiểm tra tay).
