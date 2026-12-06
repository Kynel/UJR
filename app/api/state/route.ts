import { connection } from "next/server";
import { db } from "@/lib/db";
import { kstDay, RANGE_DAYS } from "@/lib/rooms";

export async function GET() {
  await connection(); // read at request time, never while building
  const s = db();
  const from = kstDay(0);
  const to = kstDay(RANGE_DAYS - 1);
  const [members, availability, slots, rehearsals, meta] = await Promise.all([
    s.from("members").select("id,name,icon,is_leader").order("created_at"),
    s.from("availability").select("member_id,day").gte("day", from).lte("day", to),
    s.from("slots").select("room,day,open").gte("day", from).lte("day", to),
    s.from("rehearsals").select("day,room").gte("day", from).order("day"),
    s.from("meta").select("value").eq("key", "polled_at").maybeSingle(),
  ]);
  const err = members.error ?? availability.error ?? slots.error ?? rehearsals.error ?? meta.error;
  if (err) return Response.json({ error: err.message }, { status: 500 });
  return Response.json({
    today: from,
    members: members.data,
    availability: availability.data,
    slots: slots.data,
    rehearsals: rehearsals.data,
    polledAt: meta.data?.value ?? null,
  });
}
