/** Chuẩn hoá + kiểm tra email. Trả về email đã chuẩn hoá hoặc null nếu không hợp lệ. */
export function normalizeEmail(raw: string | null | undefined): string | null {
  if (!raw) return null;
  // Bỏ khoảng trắng kẹt trong email do lỗi nhập liệu (vd "anhquancompany@gmail. com")
  const email = raw.trim().toLowerCase().replace(/\s+/g, "");
  // Kiểm tra cơ bản: có @, có dấu chấm sau @, không chứa khoảng trắng/ký tự lạ
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return null;
  if (email.length > 254) return null;
  return email;
}

/**
 * Tách 1 ô email có thể chứa nhiều địa chỉ (ngăn bằng dấu phẩy, /, ; hoặc <br>)
 * thành danh sách email hợp lệ. Dữ liệu Trang Vàng có nhiều ô kiểu
 * "a@x.com, b@y.com" hoặc "a@x.com/b@y.com" — tách ra để không mất liên hệ.
 * Trả về [] nếu không có email hợp lệ nào.
 */
export function extractEmails(cell: string | null | undefined): string[] {
  if (!cell) return [];
  const cleaned = cell
    .replace(/&lt;br&gt;|&gt;|<br\s*\/?>/gi, ",")
    .replace(/^'+/, "") // bỏ dấu ' đầu ô (do file nguồn)
    .trim();
  const parts = cleaned.split(/[,;/\n]+/);
  const out: string[] = [];
  for (const p of parts) {
    const e = normalizeEmail(p);
    if (e && !out.includes(e)) out.push(e);
  }
  return out;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Parser CSV tối giản (hỗ trợ field có dấu ngoặc kép "..." và dấu phẩy bên trong).
 * Không cần thêm dependency cho việc này.
 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const clean = text.replace(/^\uFEFF/, ""); // bỏ BOM
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    if (row.some((c) => c.trim() !== "")) rows.push(row);
  }
  return rows;
}

/** Map tên cột CSV (nhiều biến thể) về field chuẩn. */
const HEADER_ALIASES: Record<string, string> = {
  email: "email",
  "e-mail": "email",
  mail: "email",
  "địa chỉ email": "email",
  company: "company",
  name: "company",
  "tên": "company",
  "tên công ty": "company",
  "ten cong ty": "company",
  phone: "phone",
  "số điện thoại": "phone",
  "so dien thoai": "phone",
  "sdt": "phone",
  tel: "phone",
  region: "region",
  "khu vực": "region",
  "khu vuc": "region",
  "tỉnh/thành": "region",
  address: "address",
  "địa chỉ": "address",
};

export interface ParsedContactRow {
  email: string | null;
  company: string;
  phone: string;
  region: string;
}

/** Chuyển CSV text thành danh sách dòng đã map theo header.
 *  1 ô email có thể tách thành nhiều dòng (mỗi email 1 dòng) — xem extractEmails. */
export function parseContactsCsv(text: string): ParsedContactRow[] {
  const rows = parseCsv(text);
  if (rows.length < 2) return [];
  const header = rows[0].map((h) =>
    h.trim().toLowerCase().replace(/\s+/g, " ")
  );
  const colIndex: Record<string, number> = {};
  header.forEach((h, i) => {
    const mapped = HEADER_ALIASES[h];
    if (mapped && colIndex[mapped] === undefined) colIndex[mapped] = i;
  });
  if (colIndex.email === undefined) return []; // không có cột email → không import được
  const out: ParsedContactRow[] = [];
  for (const r of rows.slice(1)) {
    const company = (r[colIndex.company] ?? "").trim();
    const phone = (r[colIndex.phone] ?? "").trim();
    const region = (r[colIndex.region] ?? "").trim();
    const emails = extractEmails(r[colIndex.email] ?? "");
    if (emails.length === 0) {
      out.push({ email: null, company, phone, region });
    } else {
      for (const email of emails) out.push({ email, company, phone, region });
    }
  }
  return out;
}
