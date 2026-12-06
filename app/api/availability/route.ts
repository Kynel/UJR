import { db } from "@/lib/db";
import { inRange } from "@/lib/rooms";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const memberId = body?.memberId;
  const day = body?.day;
  if (typeof memberId !== "string") return Response.json({ error: "잘못된 요청이에요" }, { status: 400 });
  if (!inRange(day)) return Response.json({ error: "고를 수 없는 날이에요" }, { status: 400 });
  const s = db();
  const { error } = body.on
    ? await s.from("availability").upsert({ member_id: memberId, day })
    : await s.from("availability").delete().eq("member_id", memberId).eq("day", day);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
