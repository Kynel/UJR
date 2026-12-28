import { db, deadline, failed, isId } from "@/lib/db";

/** The band's leader hands the band over to another of its members. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!isId(body?.to)) return Response.json({ error: "잘못된 요청이에요" }, { status: 400 });
  const no = () => Response.json({ error: "밴드장만 넘길 수 있어요" }, { status: 403 });
  if (!isId(body.memberId)) return no();
  const s = db();
  const signal = deadline();
  const { data: me, error } = await s.from("members").select("band,is_leader").eq("id", body.memberId).abortSignal(signal).maybeSingle();
  if (error) return failed(error);
  if (!me) return no();
  if (!me.is_leader) {
    // A hand-over that went through, asked for again because its answer never came back: it is done, so it is not refused.
    const { data: done, error: doneError } = await s.from("members").select("id").eq("id", body.to).eq("band", me.band).eq("is_leader", true).abortSignal(signal).maybeSingle();
    if (doneError) return failed(doneError);
    return done ? Response.json({ ok: true }) : no();
  }
  // The new leader first, then everyone else, so a failure half way leaves the band with a leader (asked again, it ends
  // the same). Two hand-overs at once, to different members, would each take the other's new leader down in the second
  // step: so the last word of each is its own new leader again, and the band ends with two rather than none (the next
  // hand-over leaves one).
  const lead = () => s.from("members").update({ is_leader: true }).eq("id", body.to).eq("band", me.band).select("id").abortSignal(signal).maybeSingle();
  const { data: next, error: nextError } = await lead();
  if (nextError) return failed(nextError);
  if (!next) return Response.json({ error: "프로필을 찾지 못했어요" }, { status: 404 });
  const { error: restError } = await s.from("members").update({ is_leader: false }).eq("band", me.band).eq("is_leader", true).neq("id", body.to).abortSignal(signal);
  if (restError) return failed(restError);
  const { error: lastError } = await lead();
  if (lastError) return failed(lastError);
  return Response.json({ ok: true });
}
