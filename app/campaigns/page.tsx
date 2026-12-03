import { ensureMigrated, getDb, getSetting } from "@/lib/db/client";
import CampaignForm from "@/components/CampaignForm";
import CampaignActions from "@/components/CampaignActions";
import { PageHeader, ProgressBar, StatusPill } from "@/components/ui";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  draft: "Nháp",
  active: "Đang chạy",
  paused: "Tạm dừng",
  done: "Hoàn thành",
};

export default async function CampaignsPage() {
  await ensureMigrated();
  const db = getDb();
  const { rows } = await db.execute("SELECT * FROM campaigns ORDER BY id DESC");
  const activeId = await getSetting("active_campaign_id");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Chiến dịch"
        sub="Chỉ 1 chiến dịch active tại 1 thời điểm — kích hoạt chiến dịch mới sẽ tự tạm dừng chiến dịch đang chạy. Cron 08:00 giờ VN gửi theo chiến dịch đang active."
        actions={
          <span className="badge badge-blue px-3 py-1 text-[13px]">
            {rows.length} chiến dịch
          </span>
        }
      />
      <CampaignForm />
      <div className="space-y-4">
        {rows.map((c) => {
          const total = Number(c.total_target ?? 0);
          const sent = Number(c.sent_count ?? 0);
          const pct = total > 0 ? Math.round((sent / total) * 100) : 0;
          const isActive = String(activeId) === String(c.id) && c.status === "active";
          return (
            <div key={String(c.id)} className="card card-hover p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                    {String(c.name)}
                    {isActive && <span className="badge badge-green">ĐANG CHẠY</span>}
                  </h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
                    <StatusPill
                      status={String(c.status)}
                      label={STATUS_LABEL[String(c.status)] ?? String(c.status)}
                    />
                    <span>
                      Giới hạn {String(c.daily_limit)}/ngày · Xoay mẫu:{" "}
                      {c.rotation_enabled ? "bật" : "tắt"} · Khung giờ{" "}
                      {String(c.window_start)}–{String(c.window_end)} (giờ VN)
                    </span>
                  </p>
                </div>
                <CampaignActions
                  id={Number(c.id)}
                  status={String(c.status)}
                  isActive={isActive}
                />
              </div>
              <div className="mt-4">
                <ProgressBar pct={pct} />
                <p className="mt-2 text-sm text-slate-500">
                  Đã gửi{" "}
                  <b className="text-slate-700 tabular-nums">
                    {sent}/{total}
                  </b>{" "}
                  ({pct}%)
                </p>
              </div>
            </div>
          );
        })}
        {rows.length === 0 && (
          <div className="card p-8 text-center">
            <p className="text-sm text-slate-500">Chưa có chiến dịch nào.</p>
          </div>
        )}
      </div>
    </div>
  );
}
