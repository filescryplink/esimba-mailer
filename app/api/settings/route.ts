import { NextRequest, NextResponse } from "next/server";
import {
  ensureMigrated,
  getSetting,
  getTodayCount,
  setSetting,
} from "@/lib/db/client";

export const dynamic = "force-dynamic";

/** GET /api/settings — daily_limit + paused + sentToday. */
export async function GET() {
  await ensureMigrated();
  return NextResponse.json({
    daily_limit: Number((await getSetting("daily_limit")) ?? "90"),
    paused: (await getSetting("paused")) === "1",
    sentToday: await getTodayCount(),
  });
}

/** POST /api/settings — { daily_limit?: 10–100, paused?: boolean } */
export async function POST(req: NextRequest) {
  await ensureMigrated();
  const body = (await req.json().catch(() => ({}))) as {
    daily_limit?: number;
    paused?: boolean;
  };
  if (typeof body.daily_limit === "number") {
    const v = Math.max(10, Math.min(100, Math.round(body.daily_limit)));
    await setSetting("daily_limit", String(v));
  }
  if (typeof body.paused === "boolean") {
    await setSetting("paused", body.paused ? "1" : "0");
  }
  return NextResponse.json({ ok: true });
}
