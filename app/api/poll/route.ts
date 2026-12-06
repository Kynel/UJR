import { connection } from "next/server";
import { db } from "@/lib/db";
import { pollAll } from "@/lib/naver";

export const maxDuration = 30;

const recent = (t: string | null | undefined) => !!t && Date.now() - Date.parse(t) < 60_000;

async function run() {
  await connection();
  const s = db();
  // value: when the rooms were last brought up to date; updated_at: when a run last started
  const { data: last } = await s.from("meta").select("value,updated_at").eq("key", "polled_at").maybeSingle();
  if (recent(last?.value) || recent(last?.updated_at)) return Response.json({ ok: true, skipped: true, polledAt: last?.value ?? null });
  // claimed before asking Naver: a call while this one runs (a tap during the half-hourly run) or just after it failed is skipped
  if (last) await s.from("meta").update({ updated_at: new Date().toISOString() }).eq("key", "polled_at");
  try {
    const { rows, failed } = await pollAll();
    if (!rows.length) throw new Error(failed[0] ?? "no rooms");
    const { error } = await s.from("slots").upsert(rows);
    if (error) throw new Error(error.message);
    const polledAt = new Date().toISOString();
    await s.from("meta").upsert({ key: "polled_at", value: polledAt, updated_at: polledAt });
    // a room Naver did not answer for keeps its last rows; the others are up to date
    return Response.json({ ok: true, rows: rows.length, polledAt, ...(failed.length ? { failed } : {}) });
  } catch (e) {
    console.error(e);
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}

export const GET = run;
export const POST = run;
