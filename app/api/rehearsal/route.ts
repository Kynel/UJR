import { db, deadline, failed, isId } from "@/lib/db";
import { bandOf, inRange, ROOMS, roomsOf, type Band } from "@/lib/rooms";

/** The band `memberId` leads, or the answer when they may not change a schedule (or when that could not be checked). */
async function leading(memberId: unknown, what: string, signal: AbortSignal): Promise<Band | Response> {
  const no = () => Response.json({ error: `밴드장만 ${what}할 수 있어요` }, { status: 403 });
  if (!isId(memberId)) return no();
  const { data, error } = await db().from("members").select("band,is_leader").eq("id", memberId).abortSignal(signal).maybeSingle();
  if (error) return failed(error);
  return (data?.is_leader && bandOf(data.band)) || no();
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const day = body?.day;
  if (!ROOMS.some((r) => r.id === body?.room)) return Response.json({ error: "잘못된 요청이에요" }, { status: 400 });
  if (!inRange(day)) return Response.json({ error: "확정할 수 없는 날이에요" }, { status: 400 });
  const signal = deadline();
  const band = await leading(body.memberId, "확정", signal);
  if (band instanceof Response) return band;
  // only a room of one of the band's own studios
  const room = roomsOf(band).find((r) => r.id === body.room);
  if (!room) return Response.json({ error: "잘못된 요청이에요" }, { status: 400 });
  const { error } = await db().from("rehearsals").upsert({ band: band.id, day, room: room.id }, { onConflict: "band,day" }).abortSignal(signal);
  if (error) return failed(error);
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  const body = await request.json().catch(() => null);
  if (!inRange(body?.day)) return Response.json({ error: "취소할 수 없는 날이에요" }, { status: 400 });
  const signal = deadline();
  const band = await leading(body.memberId, "취소", signal);
  if (band instanceof Response) return band;
  const { error } = await db().from("rehearsals").delete().eq("band", band.id).eq("day", body.day).abortSignal(signal);
  if (error) return failed(error);
  return Response.json({ ok: true });
}
