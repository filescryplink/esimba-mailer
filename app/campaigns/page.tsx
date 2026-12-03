import { ensureMigrated, getDb, getSetting } from "@/lib/db/client";
import CampaignForm from "@/components/CampaignForm";
import CampaignActions from "@/components/CampaignActions";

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
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Chiến dịch</h1>
      <p className="text-sm text-slate-500">
        Chỉ 1 chiến dịch active tại 1 thời điểm — kích hoạt chiến dịch mới sẽ tự tạm dừng
        chiến dịch đang chạy. Cron 08:00 giờ VN gửi theo chiến dịch đang active.
      </p>
      <CampaignForm />
      <div className="space-y-3">
        {rows.map((c) => {
          const total = Number(c.total_target ?? 0);
          const sent = Number(c.sent_count ?? 0);
          const pct = total > 0 ? Math.round((sent / total) * 100) : 0;
          const isActive = String(activeId) === String(c.id) && c.status === "active";
          return (
            <div key={String(c.id)} className="rounded-lg bg-white p-4 shadow">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold">
                    {String(c.name)}{" "}
                    {isActive && (
                      <span className="rounded bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700">
                        ĐANG CHẠY
                      </span>
                    )}
                  </h2>
                  <p className="text-sm text-slate-500">
                    Trạng thái: {STATUS_LABEL[String(c.status)] ?? String(c.status)} · Giới hạn{" "}
                    {String(c.daily_limit)}/ngày · Xoay mẫu:{" "}
                    {c.rotation_enabled ? "bật" : "tắt"} · Khung giờ {String(c.window_start)}–
                    {String(c.window_end)} (giờ VN)
                  </p>
                </div>
                <CampaignActions
                  id={Number(c.id)}
                  status={String(c.status)}
                  isActive={isActive}
                />
              </div>
              <div className="mt-3 h-3 w-full overflow-hidden rounded bg-slate-200">
                <div className="h-full bg-[#0876ce]" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1 text-sm text-slate-500">
                Đã gửi {sent}/{total} ({pct}%)
              </p>
            </div>
          );
        })}
        {rows.length === 0 && (
          <p className="text-sm text-slate-500">Chưa có chiến dịch nào.</p>
        )}
      </div>
    </div>
  );
}
