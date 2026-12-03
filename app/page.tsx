import Link from "next/link";
import { getDashboardStats } from "@/lib/stats";
import PauseToggle from "@/components/PauseToggle";
import SendNowButton from "@/components/SendNowButton";
import SendTestForm from "@/components/SendTestForm";

export const dynamic = "force-dynamic";

function Card({ label, value, sub }: { label: string; value: number | string; sub?: string }) {
  return (
    <div className="rounded-lg bg-white p-4 shadow">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="text-3xl font-bold">{value}</div>
      {sub && <div className="text-xs text-slate-400">{sub}</div>}
    </div>
  );
}

const STATUS_LABEL: Record<string, string> = {
  sent: "Đã gửi",
  delivered: "Đã nhận",
  bounced: "Bounce",
  complained: "Khiếu nại",
  unsubscribed: "Hủy đăng ký",
  failed: "Lỗi",
};

export default async function DashboardPage() {
  const s = await getDashboardStats();
  const remaining = Math.max(0, s.dailyLimit - s.sentToday);
  const campaignProgress =
    s.activeCampaign && s.activeCampaign.total_target > 0
      ? Math.round((s.activeCampaign.sent_count / s.activeCampaign.total_target) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <span className="text-sm text-slate-500">
          Hôm nay (giờ VN): đã gửi <b>{s.sentToday}/{s.dailyLimit}</b> — còn {remaining} mail
        </span>
      </div>

      {s.paused && (
        <div className="rounded border border-amber-300 bg-amber-50 px-4 py-3 text-amber-800">
          ⏸️ Đang tạm dừng gửi — cron và gửi tay đều dừng cho tới khi bấm “Tiếp tục gửi”.
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card label="Tổng liên hệ" value={s.total} />
        <Card label="Chờ gửi" value={s.pending} sub="status = pending" />
        <Card label="Đã gửi" value={s.sent} sub={`Trong đó đã nhận: ${s.delivered}`} />
        <Card label="Bounce" value={s.bounced} sub={`Bị chặn: ${s.suppressed}`} />
      </div>

      <div className="rounded-lg bg-white p-4 shadow">
        <h2 className="mb-3 font-semibold">Chiến dịch đang chạy</h2>
        {s.activeCampaign ? (
          <div className="space-y-2 text-sm">
            <p>
              <b>{s.activeCampaign.name}</b> — giới hạn {s.activeCampaign.daily_limit}/ngày
            </p>
            <div className="h-3 w-full overflow-hidden rounded bg-slate-200">
              <div
                className="h-full bg-[#0876ce]"
                style={{ width: `${campaignProgress}%` }}
              />
            </div>
            <p className="text-slate-500">
              Đã gửi {s.activeCampaign.sent_count}/{s.activeCampaign.total_target} ({campaignProgress}%)
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            Chưa có chiến dịch nào đang chạy.{" "}
            <Link href="/campaigns" className="text-[#0876ce] underline">
              Tạo / kích hoạt chiến dịch
            </Link>
          </p>
        )}
        <div className="mt-4 space-y-3 border-t pt-4">
          <PauseToggle paused={s.paused} dailyLimit={s.dailyLimit} />
          <SendNowButton disabled={s.paused || !s.activeCampaign || remaining <= 0} />
          <SendTestForm />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-lg bg-white p-4 shadow">
          <h2 className="mb-3 font-semibold">Đợt gửi tiếp theo (10 liên hệ cũ nhất, chưa gửi)</h2>
          {s.nextBatch.length === 0 ? (
            <p className="text-sm text-slate-500">Không còn liên hệ chờ gửi.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {s.nextBatch.map((c) => (
                <li key={c.id} className="flex justify-between gap-2 border-b border-slate-100 py-1">
                  <span className="truncate">{c.email}</span>
                  <span className="shrink-0 text-slate-500">
                    {c.company ? c.company.slice(0, 30) : ""} {c.region ? `· ${c.region}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-slate-500">
            Cron chạy 1 lần/ngày lúc 08:00 giờ VN (01:00 UTC), gửi tối đa {s.dailyLimit} mail/đợt,
            xoay mẫu 1→2→4→5→6, mỗi mail cách nhau 1,5 giây.
          </p>
        </div>

        <div className="rounded-lg bg-white p-4 shadow">
          <h2 className="mb-3 font-semibold">Lịch sử gửi gần đây</h2>
          {s.recentSends.length === 0 ? (
            <p className="text-sm text-slate-500">Chưa có mail nào được gửi qua app.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {s.recentSends.map((r) => (
                <li key={r.id} className="flex justify-between gap-2 border-b border-slate-100 py-1">
                  <span className="truncate">{r.email ?? "(gửi thử)"}</span>
                  <span className="shrink-0 text-slate-500">
                    {r.template ?? "—"} · {STATUS_LABEL[r.status] ?? r.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
