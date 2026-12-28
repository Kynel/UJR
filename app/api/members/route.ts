import { db, deadline, failed, isId } from "@/lib/db";
import { bandOf } from "@/lib/rooms";

const ICONS = ["mic", "guitar", "bass", "drum", "keys"];
const COLS = "id,name,icon,is_leader";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 12) : "";
  const icon = ICONS.includes(body?.icon) ? body.icon : "";
  if (!name || !icon) return Response.json({ error: "이름과 악기를 골라 주세요" }, { status: 400 });
  const band = bandOf(body?.band ?? "ujr"); // a page from before there were bands sends none, and means UJR
  if (!band) return Response.json({ error: "밴드를 찾지 못했어요" }, { status: 400 });
  const s = db();
  const signal = deadline();
  // The page names a new profile itself. Sent again after an answer that never came back, it finds the profile the
  // first try made and gives it the form's name and instrument, instead of making a second one.
  const id = isId(body?.id) ? body.id : null;
  const again = async () => {
    const { data, error } = await s.from("members").update({ name, icon }).eq("id", id).eq("band", band.id).select(COLS).abortSignal(signal).maybeSingle();
    if (error) return failed(error);
    return data && Response.json(data);
  };
  if (id) {
    const done = await again();
    if (done) return done;
  }
  const { count, error: countError } = await s.from("members").select("id", { count: "exact", head: true }).eq("band", band.id).abortSignal(signal);
  if (countError) return failed(countError);
  // the eighth profile may be this one, made by the first try while this one was on its way
  if ((count ?? 0) >= 8) return (id && (await again())) || Response.json({ error: "프로필은 8개까지 만들 수 있어요" }, { status: 400 });
  const { data, error } = await s
    .from("members")
    .insert({ ...(id ? { id } : {}), band: band.id, name, icon, is_leader: (count ?? 0) === 0 }) // a band's first profile leads it
    .select(COLS)
    .abortSignal(signal)
    .single();
  // the same profile sent twice at once (the first was still on its way): the other one made it, so answer with it as it is
  if (error?.code === "23505" && id) {
    const { data: made, error: readError } = await s.from("members").select(COLS).eq("id", id).eq("band", band.id).abortSignal(signal).maybeSingle();
    return readError ? failed(readError) : made ? Response.json(made) : Response.json({ error: "잘못된 요청이에요" }, { status: 400 });
  }
  if (error) return failed(error);
  if (data.is_leader) {
    // Two first profiles made at the same moment both found the band empty: the earlier one leads, the other steps down.
    const { data: first, error: firstError } = await s.from("members").select("id").eq("band", band.id).eq("is_leader", true).order("created_at").order("id").limit(1).abortSignal(signal).maybeSingle();
    if (!firstError && first && first.id !== data.id) {
      const { error: downError } = await s.from("members").update({ is_leader: false }).eq("id", data.id).abortSignal(signal);
      if (!downError) data.is_leader = false;
    }
  }
  return Response.json(data);
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 12) : "";
  const icon = ICONS.includes(body?.icon) ? body.icon : "";
  if (!name || !icon) return Response.json({ error: "이름과 악기를 골라 주세요" }, { status: 400 });
  const lost = () => Response.json({ error: "프로필을 찾지 못했어요" }, { status: 404 });
  if (!isId(body?.id)) return lost();
  const { data, error } = await db().from("members").update({ name, icon }).eq("id", body.id).select(COLS).abortSignal(deadline()).maybeSingle();
  if (error) return failed(error);
  if (!data) return lost();
  return Response.json(data);
}
