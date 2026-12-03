import { ensureMigrated, getDb, getSetting, getTodayCount, vnToday } from "@/lib/db/client";

export interface DashboardStats {
  total: number;
  pending: number;
  sent: number;
  delivered: number;
  bounced: number;
  suppressed: number;
  sentToday: number;
  dailyLimit: number;
  paused: boolean;
  activeCampaign: { id: number; name: string; daily_limit: number; sent_count: number; total_target: number } | null;
  nextBatch: Array<{ id: number; email: string; company: string | null; region: string | null }>;
  recentSends: Array<{
    id: number;
    email: string;
    company: string | null;
    template: string | null;
    status: string;
    sent_at: string;
    resend_id: string | null;
  }>;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  await ensureMigrated();
  const db = getDb();
  const counts = await db.execute(
    `SELECT status, COUNT(*) AS n FROM contacts GROUP BY status`
  );
  const byStatus: Record<string, number> = {};
  let total = 0;
  for (const r of counts.rows) {
    byStatus[String(r.status)] = Number(r.n);
    total += Number(r.n);
  }
  const { rows: sup } = await db.execute("SELECT COUNT(*) AS n FROM suppressions");
  const suppressed = Number(sup[0]?.n ?? 0);

  const activeId = await getSetting("active_campaign_id");
  let activeCampaign: DashboardStats["activeCampaign"] = null;
  if (activeId) {
    const { rows } = await db.execute({
      sql: "SELECT id, name, daily_limit, sent_count, total_target FROM campaigns WHERE id = ? AND status = 'active'",
      args: [Number(activeId)],
    });
    if (rows[0]) activeCampaign = rows[0] as unknown as DashboardStats["activeCampaign"];
  }

  const { rows: next } = await db.execute({
    sql: `SELECT c.id, c.email, c.company, c.region FROM contacts c
          WHERE c.status = 'pending'
            AND NOT EXISTS (SELECT 1 FROM suppressions s WHERE s.email = c.email)
          ORDER BY c.id ASC LIMIT 10`,
    args: [],
  });
  const { rows: recent } = await db.execute({
    sql: `SELECT s.id, c.email, c.company, t.slug AS template, s.status, s.sent_at, s.resend_id
          FROM sends s
          LEFT JOIN contacts c ON c.id = s.contact_id
          LEFT JOIN templates t ON t.id = s.template_id
          ORDER BY s.id DESC LIMIT 20`,
    args: [],
  });

  return {
    total,
    pending: byStatus.pending ?? 0,
    sent: (byStatus.sent ?? 0) + (byStatus.delivered ?? 0),
    delivered: byStatus.delivered ?? 0,
    bounced: byStatus.bounced ?? 0,
    suppressed,
    sentToday: await getTodayCount(),
    dailyLimit: Number((await getSetting("daily_limit")) ?? "90"),
    paused: (await getSetting("paused")) === "1",
    activeCampaign,
    nextBatch: next as unknown as DashboardStats["nextBatch"],
    recentSends: recent as unknown as DashboardStats["recentSends"],
  };
}

export { vnToday };
