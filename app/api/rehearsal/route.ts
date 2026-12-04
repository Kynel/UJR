import { db } from "@/lib/db";
import { ROOMS } from "@/lib/rooms";

async function leader(memberId: unknown) {
  if (typeof memberId !== "string") return false;
  const { data } = await db().from("members").select("is_leader").eq("id", memberId).maybeSingle();
  return !!data?.is_leader;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const day = body?.day;
  const room = ROOMS.find((r) => r.id === body?.room);
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !room)
    return Response.json({ error: "bad request" }, { status: 400 });
  if (!(await leader(body.memberId))) return Response.json({ error: "밴드장만 확정할 수 있어요" }, { status: 403 });
  const { error } = await db().from("rehearsals").upsert({ day, room: room.id });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  const body = await request.json().catch(() => null);
  if (typeof body?.day !== "string") return Response.json({ error: "bad request" }, { status: 400 });
  if (!(await leader(body.memberId))) return Response.json({ error: "밴드장만 취소할 수 있어요" }, { status: 403 });
  const { error } = await db().from("rehearsals").delete().eq("day", body.day);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
