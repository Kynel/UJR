import { db } from "@/lib/db";
import { pollAll } from "@/lib/naver";

export const maxDuration = 30;

async function run() {
  const s = db();
  const { data: last } = await s.from("meta").select("value").eq("key", "polled_at").maybeSingle();
  if (last?.value && Date.now() - Date.parse(last.value) < 60_000)
    return Response.json({ ok: true, skipped: true, polledAt: last.value });
  try {
    const rows = await pollAll();
    const { error } = await s.from("slots").upsert(rows);
    if (error) throw new Error(error.message);
    const polledAt = new Date().toISOString();
    await s.from("meta").upsert({ key: "polled_at", value: polledAt, updated_at: polledAt });
    return Response.json({ ok: true, rows: rows.length, polledAt });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}

export const GET = run;
export const POST = run;
