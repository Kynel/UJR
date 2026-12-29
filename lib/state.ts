import { db } from "@/lib/db";
import { type Band, hoursKey, kstDay, polledKey, RANGE_DAYS, roomsOf } from "@/lib/rooms";

export type Member = { id: string; name: string; icon: string; is_leader: boolean };
export type State = {
  band: string;
  today: string;
  members: Member[];
  availability: { member_id: string; day: string }[];
  slots: { room: string; day: string; open: boolean }[];
  rehearsals: { day: string; room: string }[];
  polledAt: string | null;
};

/** One band's schedule as it is now, from today (in Korea) to the end of the range. Throws what the database answered when it failed. */
export async function readState(band: Band): Promise<State> {
  const s = db();
  const from = kstDay(0);
  const to = kstDay(RANGE_DAYS - 1);
  const rooms = roomsOf(band).map((r) => r.id);
  // An answer holds 1,000 rows at most, so the rooms are asked for a few at a time: each lot fits even when every evening is free.
  const lot = Math.floor(1000 / RANGE_DAYS);
  const lots = Array.from({ length: Math.ceil(rooms.length / lot) }, (_, i) => rooms.slice(i * lot, (i + 1) * lot));
  const [members, rehearsals, meta, ...free] = await Promise.all([
    s.from("members").select("id,name,icon,is_leader").eq("band", band.id).order("created_at"),
    s.from("rehearsals").select("day,room").eq("band", band.id).gte("day", from).order("day"),
    s.from("meta").select("value").eq("key", polledKey(band)).maybeSingle(),
    // only the evenings (the band's hours) that are free: the page asks nothing else of a room
    ...lots.map((ids) => s.from("slots").select("room,day,open").in("room", ids).eq("hours", hoursKey(band)).eq("open", true).gte("day", from).lte("day", to)),
  ]);
  const err = members.error ?? rehearsals.error ?? meta.error ?? free.find((f) => f.error)?.error;
  if (err) throw err;
  const ids = (members.data ?? []).map((m) => m.id);
  // the days of this band's members (none to ask about while the band has no profile yet)
  const availability = ids.length ? await s.from("availability").select("member_id,day").in("member_id", ids).gte("day", from).lte("day", to) : { data: [], error: null };
  if (availability.error) throw availability.error;
  return {
    band: band.id,
    today: from,
    members: members.data ?? [],
    availability: availability.data ?? [],
    slots: free.flatMap((f) => f.data ?? []),
    rehearsals: rehearsals.data ?? [],
    polledAt: meta.data?.value ?? null,
  };
}
