import { db } from "@/lib/db";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const memberId = body?.memberId;
  const day = body?.day;
  if (typeof memberId !== "string" || typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day))
    return Response.json({ error: "bad request" }, { status: 400 });
  const s = db();
  const { error } = body.on
    ? await s.from("availability").upsert({ member_id: memberId, day })
    : await s.from("availability").delete().eq("member_id", memberId).eq("day", day);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
