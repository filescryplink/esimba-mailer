-- ESIMBA Mailer — Turso (libSQL) schema
-- Chạy tự động khi app khởi động (lib/db/migrate.ts, CREATE TABLE IF NOT EXISTS).
-- Múi giờ: mọi ngày tháng lưu theo giờ Việt Nam (Asia/Ho_Chi_Minh, UTC+7).

-- Liên hệ (công ty du lịch nhận email mời đối tác)
CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,          -- luôn lowercase + trim khi import
  company TEXT,                        -- tên công ty
  phone TEXT,
  region TEXT,                         -- khu vực: Hà Nội, TP.HCM, Đà Nẵng...
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','sent','delivered','bounced','complained','unsubscribed','invalid')),
  source TEXT,                         -- nguồn import: csv-upload, seed-local, manual
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  sent_at TEXT,                        -- lần gửi thành công gần nhất (giờ VN)
  last_error TEXT                      -- lỗi gửi/bounce gần nhất (để xem, không chứa secret)
);
CREATE INDEX IF NOT EXISTS idx_contacts_status ON contacts(status);
CREATE INDEX IF NOT EXISTS idx_contacts_region ON contacts(region);

-- Mẫu email (seed 5 mẫu đã duyệt: template-01, 02, 04, 05, 06 — KHÔNG có 03)
CREATE TABLE IF NOT EXISTS templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,           -- template-01 ...
  name TEXT NOT NULL,                  -- tên hiển thị tiếng Việt
  subject TEXT NOT NULL,
  html_body TEXT NOT NULL,
  text_body TEXT NOT NULL,
  rotation_order INTEGER NOT NULL DEFAULT 0,  -- thứ tự xoay 1→2→4→5→6
  is_active INTEGER NOT NULL DEFAULT 1,       -- 1 = dùng trong vòng xoay
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Chiến dịch gửi
CREATE TABLE IF NOT EXISTS campaigns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','active','paused','done')),
  daily_limit INTEGER NOT NULL DEFAULT 90,    -- giới hạn/ngày, 10–100
  rotation_enabled INTEGER NOT NULL DEFAULT 1, -- 1 = xoay mẫu 1→2→4→5→6, 0 = chỉ dùng mẫu đầu tiên đang active
  window_start TEXT NOT NULL DEFAULT '08:00', -- khung giờ gửi (giờ VN, HH:MM)
  window_end TEXT NOT NULL DEFAULT '20:00',
  total_target INTEGER NOT NULL DEFAULT 0,    -- tổng số liên hệ lúc tạo (để tính tiến độ)
  sent_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Lịch sử từng lần gửi (1 dòng = 1 email riêng lẻ tới 1 người nhận)
CREATE TABLE IF NOT EXISTS sends (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id INTEGER REFERENCES contacts(id),
  campaign_id INTEGER REFERENCES campaigns(id),
  template_id INTEGER REFERENCES templates(id),
  resend_id TEXT,                      -- message id Resend trả về (vd: re_...)
  status TEXT NOT NULL DEFAULT 'sent'
    CHECK (status IN ('sent','delivered','bounced','complained','unsubscribed','failed')),
  error TEXT,
  sent_at TEXT NOT NULL DEFAULT (datetime('now'))  -- giờ VN
);
CREATE INDEX IF NOT EXISTS idx_sends_contact ON sends(contact_id);
CREATE INDEX IF NOT EXISTS idx_sends_sent_at ON sends(sent_at);
CREATE INDEX IF NOT EXISTS idx_sends_resend ON sends(resend_id);

-- Danh sách chặn (bounce / complaint / unsubscribed / invalid) — KHÔNG BAO GIỜ gửi lại
CREATE TABLE IF NOT EXISTS suppressions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  reason TEXT NOT NULL               -- bounced | complained | unsubscribed | invalid | manual
    CHECK (reason IN ('bounced','complained','unsubscribed','invalid','manual')),
  detail TEXT,                       -- chi tiết bounce (vd: 550 No Such User)
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Cài đặt key/value
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- daily_limit: giới hạn gửi/ngày mặc định (90 — dưới trần 100/ngày của Resend Free)
-- paused: 1 = tạm dừng mọi lần gửi (cron + gửi tay đều dừng)
-- last_template_index: vị trí vòng xoay mẫu (0-based)
-- active_campaign_id: chiến dịch đang chạy

-- Bộ đếm số mail đã gửi thành công trong ngày (1 dòng/ngày, ngày theo giờ VN)
CREATE TABLE IF NOT EXISTS daily_counters (
  date TEXT PRIMARY KEY,               -- YYYY-MM-DD (giờ VN)
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
