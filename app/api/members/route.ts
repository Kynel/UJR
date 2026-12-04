import { db } from "@/lib/db";

const ICONS = ["mic", "guitar", "bass", "drum", "keys"];

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 12) : "";
  const icon = ICONS.includes(body?.icon) ? body.icon : "";
  if (!name || !icon) return Response.json({ error: "이름과 악기를 골라 주세요" }, { status: 400 });
  const s = db();
  const { count, error: countError } = await s.from("members").select("id", { count: "exact", head: true });
  if (countError) return Response.json({ error: countError.message }, { status: 500 });
  if ((count ?? 0) >= 8) return Response.json({ error: "프로필은 8개까지 만들 수 있어요" }, { status: 400 });
  const { data, error } = await s
    .from("members")
    .insert({ name, icon, is_leader: (count ?? 0) === 0 })
    .select("id,name,icon,is_leader")
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json(data);
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 12) : "";
  const icon = ICONS.includes(body?.icon) ? body.icon : "";
  if (!id || !name || !icon) return Response.json({ error: "이름과 악기를 골라 주세요" }, { status: 400 });
  const { data, error } = await db().from("members").update({ name, icon }).eq("id", id).select("id,name,icon,is_leader").maybeSingle();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  if (!data) return Response.json({ error: "프로필을 찾지 못했어요" }, { status: 404 });
  return Response.json(data);
}
