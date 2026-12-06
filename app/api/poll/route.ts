import { connection } from "next/server";
import { db, failed } from "@/lib/db";
import { pollAll } from "@/lib/naver";

export const maxDuration = 30;

async function run() {
  await connection();
  const start = Date.now();
  const s = db();
  // The run is claimed before Naver is asked, in one step: of two calls at once (the half-hourly run and a tap) only
  // one gets the row back. A call while a run is on its way, or within a minute of the last one, is skipped.
  // (updated_at: when a run last started or finished; value: when the rooms were last brought up to date)
  const { data: claimed, error } = await s
    .from("meta")
    .update({ updated_at: new Date(start).toISOString() })
    .eq("key", "polled_at")
    .lt("updated_at", new Date(start - 60_000).toISOString())
    .select("value");
  if (error) return failed(error);
  if (!claimed.length) {
    const { data: last, error: lastError } = await s.from("meta").select("value").eq("key", "polled_at").maybeSingle();
    if (lastError) return failed(lastError);
    if (last) return Response.json({ ok: true, skipped: true, polledAt: last.value });
    // no row yet (a new database): this first run makes it
  }
  try {
    // Naver gets what is left of the function's time limit, leaving a few seconds to save what it answered
    const { rows, failed: missed } = await pollAll(Math.max(1_000, 25_000 - (Date.now() - start)));
    if (missed.length) console.error(missed.map((m) => m.reason));
    if (!rows.length) throw new Error("no room answered");
    const { error } = await s.from("slots").upsert(rows);
    if (error) throw error;
    const polledAt = new Date().toISOString();
    const { error: metaError } = await s.from("meta").upsert({ key: "polled_at", value: polledAt, updated_at: polledAt });
    if (metaError) console.error(metaError); // the rooms are saved all the same; the claim above still holds off the next run for a minute
    // a room Naver did not answer for keeps its last rows; the others are up to date
    return Response.json({ ok: true, rows: rows.length, polledAt, ...(missed.length ? { failed: missed.map((m) => m.room) } : {}) });
  } catch (e) {
    console.error(e); // the reason stays in the server's log
    return Response.json({ error: "poll failed" }, { status: 502 });
  }
}

export const GET = run;
export const POST = run;
