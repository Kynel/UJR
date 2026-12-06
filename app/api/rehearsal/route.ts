import { db, deadline, failed, isId } from "@/lib/db";
import { inRange, ROOMS } from "@/lib/rooms";

/** Whether the member is the band's leader; null when the database could not be asked. */
async function leader(memberId: unknown, signal: AbortSignal): Promise<boolean | null> {
  if (!isId(memberId)) return false;
  const { data, error } = await db().from("members").select("is_leader").eq("id", memberId).abortSignal(signal).maybeSingle();
  if (error) {
    console.error(error);
    return null;
  }
  return !!data?.is_leader;
}

/** The answer when `memberId` may not change the schedule, or when that could not be checked. */
async function refuse(memberId: unknown, what: string, signal: AbortSignal) {
  const ok = await leader(memberId, signal);
  if (ok === null) return Response.json({ error: "server error" }, { status: 500 });
  if (!ok) return Response.json({ error: `밴드장만 ${what}할 수 있어요` }, { status: 403 });
  return null;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const day = body?.day;
  const room = ROOMS.find((r) => r.id === body?.room);
  if (!room) return Response.json({ error: "잘못된 요청이에요" }, { status: 400 });
  if (!inRange(day)) return Response.json({ error: "확정할 수 없는 날이에요" }, { status: 400 });
  const signal = deadline();
  const no = await refuse(body.memberId, "확정", signal);
  if (no) return no;
  const { error } = await db().from("rehearsals").upsert({ day, room: room.id }).abortSignal(signal);
  if (error) return failed(error);
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  const body = await request.json().catch(() => null);
  if (!inRange(body?.day)) return Response.json({ error: "취소할 수 없는 날이에요" }, { status: 400 });
  const signal = deadline();
  const no = await refuse(body.memberId, "취소", signal);
  if (no) return no;
  const { error } = await db().from("rehearsals").delete().eq("day", body.day).abortSignal(signal);
  if (error) return failed(error);
  return Response.json({ ok: true });
}
