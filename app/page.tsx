import Link from "next/link";
import { getDashboardStats } from "@/lib/stats";
import PauseToggle from "@/components/PauseToggle";
import SendNowButton from "@/components/SendNowButton";
import SendTestForm from "@/components/SendTestForm";
import { PageHeader, ProgressBar, StatCard, StatusPill } from "@/components/ui";

export const dynamic = "force-dynamic";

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
  const dailyPct =
    s.dailyLimit > 0 ? Math.round((s.sentToday / s.dailyLimit) * 100) : 0;
  const campaignProgress =
    s.activeCampaign && s.activeCampaign.total_target > 0
      ? Math.round((s.activeCampaign.sent_count / s.activeCampaign.total_target) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        sub={
          <>
            Hôm nay (giờ VN): đã gửi{" "}
            <b className="text-slate-800">
              {s.sentToday}/{s.dailyLimit}
            </b>{" "}
            — còn {remaining} mail
          </>
        }
      />

      {s.paused && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span className="mt-0.5 inline-block h-2 w-2 shrink-0 rounded-full bg-amber-500" />
          <p>
            <b>Đang tạm dừng gửi</b> — cron và gửi tay đều dừng cho tới khi bấm “Tiếp tục
            gửi”.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard icon="users" label="Tổng liên hệ" value={s.total} accent="blue" />
        <StatCard
          icon="clock"
          label="Chờ gửi"
          value={s.pending}
          sub="status = pending"
          accent="amber"
        />
        <StatCard
          icon="check"
          label="Đã gửi"
          value={s.sent}
          sub={`Trong đó đã nhận: ${s.delivered}`}
          accent="green"
        />
        <StatCard
          icon="alert"
          label="Bounce"
          value={s.bounced}
          sub={`Bị chặn: ${s.suppressed}`}
          accent="red"
        />
      </div>

      {/* Hạn mức hôm nay */}
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="section-title">Hạn mức gửi hôm nay</h2>
          <span className="text-sm font-semibold text-slate-700 tabular-nums">
            {s.sentToday}/{s.dailyLimit} mail
            <span className="ml-2 font-normal text-slate-400">({dailyPct}%)</span>
          </span>
        </div>
        <ProgressBar pct={dailyPct} className="mt-3" />
        <p className="mt-2 text-xs text-slate-500">
          Còn {remaining} mail trong hạn mức hôm nay. Resend Free tối đa 100/ngày.
        </p>
      </div>

      <div className="card p-5">
        <h2 className="section-title">Chiến dịch đang chạy</h2>
        {s.activeCampaign ? (
          <div className="mt-3 space-y-3 text-sm">
            <p className="text-slate-700">
              <b className="text-slate-900">{s.activeCampaign.name}</b>
              <span className="text-slate-500">
                {" "}
                — giới hạn {s.activeCampaign.daily_limit}/ngày
              </span>
            </p>
            <ProgressBar pct={campaignProgress} />
            <p className="text-slate-500">
              Đã gửi {s.activeCampaign.sent_count}/{s.activeCampaign.total_target} (
              {campaignProgress}%)
            </p>
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-500">
            Chưa có chiến dịch nào đang chạy.{" "}
            <Link href="/campaigns" className="font-medium text-[#0876ce] hover:underline">
              Tạo / kích hoạt chiến dịch
            </Link>
          </p>
        )}
        <div className="mt-5 space-y-4 border-t border-slate-100 pt-5">
          <PauseToggle paused={s.paused} dailyLimit={s.dailyLimit} />
          <SendNowButton disabled={s.paused || !s.activeCampaign || remaining <= 0} />
          <SendTestForm />
        </div>
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="section-title">Đợt gửi tiếp theo</h2>
          <p className="section-sub">10 liên hệ cũ nhất, chưa gửi</p>
          {s.nextBatch.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Không còn liên hệ chờ gửi.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {s.nextBatch.map((c, i) => (
                <li key={c.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e8f2fb] text-xs font-bold text-[#0755a0]">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium text-slate-800">
                    {c.email}
                  </span>
                  <span className="shrink-0 truncate text-xs text-slate-500">
                    {c.company ? c.company.slice(0, 30) : ""}
                    {c.region ? ` · ${c.region}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 rounded-lg bg-[#f0f6ff] px-3 py-2 text-xs leading-relaxed text-slate-500">
            Cron chạy 1 lần/ngày lúc 08:00 giờ VN (01:00 UTC), gửi tối đa{" "}
            {s.dailyLimit} mail/đợt, xoay mẫu 1→2→4→5→6, mỗi mail cách nhau 1,5 giây.
          </p>
        </div>

        <div className="card p-5">
          <h2 className="section-title">Lịch sử gửi gần đây</h2>
          <p className="section-sub">Các mail đã gửi qua app</p>
          {s.recentSends.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Chưa có mail nào được gửi qua app.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {s.recentSends.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className="min-w-0 flex-1 truncate font-medium text-slate-800">
                    {r.email ?? "(gửi thử)"}
                  </span>
                  <span className="shrink-0 text-xs text-slate-500">
                    {r.template ?? "—"}
                  </span>
                  <StatusPill status={r.status} label={STATUS_LABEL[r.status] ?? r.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
