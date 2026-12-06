import { db, failed, isId } from "@/lib/db";

const ICONS = ["mic", "guitar", "bass", "drum", "keys"];
const COLS = "id,name,icon,is_leader";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 12) : "";
  const icon = ICONS.includes(body?.icon) ? body.icon : "";
  if (!name || !icon) return Response.json({ error: "이름과 악기를 골라 주세요" }, { status: 400 });
  const s = db();
  // The page names the new profile itself. Sent again after an answer that never came back, it finishes that same
  // profile (with what the form says now) instead of making a second one.
  const id = isId(body?.id) ? body.id : null;
  const again = async () => {
    const { data, error } = await s.from("members").update({ name, icon }).eq("id", id).select(COLS).maybeSingle();
    if (error) return failed(error);
    return data && Response.json(data);
  };
  if (id) {
    const done = await again();
    if (done) return done;
  }
  const { count, error: countError } = await s.from("members").select("id", { count: "exact", head: true });
  if (countError) return failed(countError);
  if ((count ?? 0) >= 8) return Response.json({ error: "프로필은 8개까지 만들 수 있어요" }, { status: 400 });
  const { data, error } = await s
    .from("members")
    .insert({ ...(id ? { id } : {}), name, icon, is_leader: (count ?? 0) === 0 })
    .select(COLS)
    .single();
  // the same profile sent twice at once (the first was still on its way): the other one made it
  if (error?.code === "23505" && id) return (await again()) ?? failed(error);
  if (error) return failed(error);
  return Response.json(data);
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 12) : "";
  const icon = ICONS.includes(body?.icon) ? body.icon : "";
  if (!name || !icon) return Response.json({ error: "이름과 악기를 골라 주세요" }, { status: 400 });
  const lost = () => Response.json({ error: "프로필을 찾지 못했어요" }, { status: 404 });
  if (!isId(body?.id)) return lost();
  const { data, error } = await db().from("members").update({ name, icon }).eq("id", body.id).select(COLS).maybeSingle();
  if (error) return failed(error);
  if (!data) return lost();
  return Response.json(data);
}
