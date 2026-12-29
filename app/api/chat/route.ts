import Anthropic from "@anthropic-ai/sdk";
import { db, deadline, failed, isId } from "@/lib/db";
import { check, claude, type Block, type Ctx, holds, kept, MODEL, type Msg, result, seal, snapshot, SYSTEM, TOOLS, unseal, usesOf } from "@/lib/chat";
import { bandOf } from "@/lib/rooms";
import { readState } from "@/lib/state";

export const maxDuration = 60;

const CAP = 100; // times a band's questions reach the model in a day (the key is the site owner's, and the site has no sign-in)
const CALLS = 4; // times the model is asked within one answer (each look-up it makes is one more)
const BRIEF = "일정 브리핑을 해 주세요";
const LONG = 100_000; // characters of a conversation
const FULL = "대화가 길어졌어요. 새 대화를 시작해 주세요";
const SPENT = "오늘은 챗봇을 다 썼어요. 내일 다시 쓸 수 있어요";

const no = (error: string, status = 400) => Response.json({ error }, { status });

/**
 * The assistant. The page sends one of:
 * - { brief: true }: a new conversation, opened with a briefing of the schedule;
 * - { text, h, s }: the person's message, with the conversation so far (h, signed by s) as this server handed it out;
 * - { approve: true, h, s }: the person allowed the change the assistant asked for, which is carried out now.
 * A briefing and a message are answered as a stream of lines of JSON: { t: "d", v } a piece of the answer's text,
 * { t: "k" } nothing yet, { t: "err", v } it failed, { t: "end", h, s, ask? } the conversation as it is now and, when
 * the assistant wants to change the schedule, the lines to show the person before they allow it.
 */
export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return no("챗봇이 아직 준비되지 않았어요", 503);
  const body = await request.json().catch(() => null);
  const band = bandOf(body?.band);
  if (!band || !isId(body?.memberId)) return no("잘못된 요청이에요");
  const mode = body.approve === true ? "approve" : body.brief === true ? "brief" : "text";
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (mode === "text" && !text) return no("잘못된 요청이에요");
  if (text.length > 500) return no("메시지는 500자까지 보낼 수 있어요");

  let msgs: Msg[] = [];
  if (mode !== "brief" && body.h !== undefined) {
    // A conversation is sent to the model whole with every message, so its length is what a message costs: past
    // LONG it has to be started over. (적용 asks the model nothing, so a change shown just before that can still be allowed.)
    const size = typeof body.h === "string" ? body.h.length : 0;
    if (size > (mode === "approve" ? 2 * LONG : LONG)) return no(FULL);
    const was = unseal(band, body.memberId, body.h, body.s);
    if (!was) return no("대화를 이어갈 수 없어요. 새 대화를 시작해 주세요");
    if (mode !== "approve" && was.length > 60) return no(FULL);
    msgs = was;
  }
  const waiting = usesOf(msgs.at(-1)); // the calls of the assistant's last answer that have no result yet
  if (mode === "approve" && !waiting.length) return no("적용할 것이 없어요");

  let ctx: Ctx;
  try {
    const state = await readState(band);
    const me = state.members.find((m) => m.id === body.memberId);
    if (!me) return no("프로필을 찾지 못했어요", 403);
    ctx = { band, state, me };
  } catch (e) {
    return failed(e);
  }

  if (mode === "approve") {
    // Looked at again as things are now (the person may no longer lead, a day may have passed), then carried out.
    const checked = waiting.map((u) => check(u, ctx));
    const stop = checked.find((c) => c.kind === "bad");
    if (stop) return no("지금은 적용할 수 없어요", 409); // (its reason is worded for the assistant, which hears it if the person writes on)
    // and only what the person was shown: if the schedule changed since (another room booked that day), it would now do something else
    // (less is fine: part of it may be done already, by an earlier 적용 that failed half way)
    const lines = checked.flatMap((c) => (c.kind === "act" ? [c.line] : []));
    if (Array.isArray(body.ask) && !within(lines, body.ask.map(String))) return no("그 사이에 일정이 바뀌었어요. 다시 요청해 주세요", 409);
    const signal = deadline();
    for (const c of checked) {
      if (c.kind !== "act") continue;
      const error = await c.run(signal);
      if (error) return failed(error);
    }
    msgs.push({
      role: "user",
      content: waiting.map((u, i) => {
        const c = checked[i];
        return result(u, c.kind === "read" ? c.text : "사용자가 적용을 눌러서 반영됐어요");
      }),
    });
    return Response.json({ ...seal(band, body.memberId, msgs), ok: true });
  }

  if (request.signal.aborted) return new Response(null, { status: 499 }); // the page has already gone: nothing is counted or asked
  // Each time the model is asked, one of the band's uses for today is used up (so a day costs no more than CAP
  // questions to it, however an answer is come by), or there is none left.
  const count = async (signal: AbortSignal) => {
    const used = await db().rpc("chat_use", { k: `chat:${band.id}:${ctx.state.today}`, cap: CAP }).abortSignal(signal);
    if (used.error) throw used.error;
    return used.data === true;
  };
  try {
    if (!(await count(deadline()))) return no(SPENT, 429);
  } catch (e) {
    return failed(e);
  }

  // The person's message, after whatever the conversation still waits for: a change they did not allow (they wrote on
  // instead), or the results of one they did, which have not been sent yet.
  const next: Block[] = [];
  const last = msgs.at(-1);
  if (waiting.length) {
    next.push(...waiting.map((u) => {
      const c = check(u, ctx);
      return c.kind === "read" ? result(u, c.text) : c.kind === "bad" ? result(u, c.why, true) : result(u, "이 변경은 끝까지 적용되지 않았어요(사용자가 취소를 눌렀거나, 적용을 누르지 않고 새 메시지를 보냈거나, 적용이 실패했어요). 지금 상태는 가장 최근 <schedule>에서 확인해요. 사용자가 여전히 원하면 다시 요청하고, 적용을 눌러야 반영된다고 알려 줘요");
    }));
  } else if (last?.role === "user") {
    msgs.pop();
    next.push(...(last.content as Block[]));
  }
  const snap = snapshot(ctx);
  if (!holds([...msgs, { role: "user", content: next }], snap)) next.push({ type: "text", text: snap });
  next.push({ type: "text", text: mode === "brief" ? BRIEF : text });
  msgs.push({ role: "user", content: next });

  const stop = new AbortController();
  if (request.signal.aborted) stop.abort();
  else request.signal.addEventListener("abort", () => stop.abort());
  // The whole answer has 50 seconds (the function is cut off at 60, without a word to the page).
  let late = false;
  const limit = setTimeout(() => {
    late = true;
    stop.abort();
  }, 50_000);
  const began = Date.now();
  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const send = (line: object) => {
        if (!open) return;
        try {
          controller.enqueue(enc.encode(JSON.stringify(line) + "\n"));
        } catch {
          open = false; // the page went away
        }
      };
      // the model thinks before it writes: something is sent meanwhile, so nothing on the way takes the silence for the end
      const beat = setInterval(() => send({ t: "k" }), 4000);
      try {
        const ask = await converse(msgs, ctx, send, stop.signal, began, count);
        send({ t: "end", ...seal(band, body.memberId, msgs), ...(ask ? { ask } : {}) });
      } catch (e) {
        if (late) send({ t: "err", v: SLOW });
        else if (!(e instanceof Anthropic.APIUserAbortError) && !stop.signal.aborted) {
          const api = e instanceof Anthropic.APIError ? e : null;
          console.error(api ? `claude: ${api.status} ${api.type} ${api.message}` : e);
          // (a failure that arrives once the answer streams has no status, only a type)
          const busy = e instanceof Anthropic.RateLimitError || e instanceof Anthropic.InternalServerError || e instanceof Anthropic.APIConnectionError || ["overloaded_error", "rate_limit_error", "api_error"].includes(api?.type ?? "");
          send({ t: "err", v: e instanceof Said ? e.message : busy ? "지금은 답하기 어려워요. 잠시 뒤에 다시 해 주세요" : "답하지 못했어요" });
        }
      } finally {
        clearInterval(beat);
        clearTimeout(limit);
        open = false;
        try {
          controller.close();
        } catch {}
      }
    },
    cancel() {
      clearTimeout(limit);
      stop.abort();
    },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}

/**
 * Whether every line of `now` (what 적용 would do) is in `shown` (the card): the same line, or a line that names
 * some of the days the card's line names ("되는 날로 표시 · 1월 2일(토)" within "되는 날로 표시 · 1월 2일(토), 1월 5일(화)").
 */
function within(now: string[], shown: string[]) {
  const parts = (lines: string[]) => lines.flatMap((l) => l.split("\n")).map((l) => l.split(" · ")).map(([label, items]) => [label, (items ?? "").split(", ")] as const);
  const card = parts(shown);
  return parts(now).every(([label, items]) => card.some(([l, of]) => l === label && items.every((i) => of.includes(i))));
}

/** A failure whose message is for the person. */
class Said extends Error {}
const SLOW = "답이 너무 오래 걸려요. 다시 물어봐 주세요";

/**
 * Ask the model, look things up for it as it asks, and add its answers to `msgs`. Its text goes to the page as it is
 * written. Ends when it has answered, or when it wants to change the schedule: then the lines that say what would
 * change are returned, and the change waits (in the conversation) for the person to allow it.
 */
async function converse(msgs: Msg[], ctx: Ctx, send: (line: object) => void, signal: AbortSignal, began: number, count: (signal: AbortSignal) => Promise<boolean>): Promise<string[] | null> {
  let said = false; // something of the answer has been written (by any of the calls)
  for (let call = 0; call < CALLS; call++) {
    // another look-up is not begun with little of the time left
    if (Date.now() - began > 35_000) throw new Said(SLOW);
    if (call && !(await count(signal))) throw new Said(SPENT); // (the first was counted before the answer began)
    let first = true; // this call has written nothing yet
    const stream = claude().beta.messages.stream(
      {
        model: MODEL,
        max_tokens: 4096, // thinking included: a ceiling on what one answer can cost
        output_config: { effort: "medium" },
        system: SYSTEM,
        tools: TOOLS,
        messages: msgs,
        cache_control: { type: "ephemeral" },
        // a request the model's safety checks decline is answered by another Claude model instead
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
      },
      { signal },
    );
    stream.on("text", (delta) => {
      send({ t: "d", v: first && said ? `\n\n${delta}` : delta });
      first = false;
      said = true;
    });
    const message = await stream.finalMessage();
    if (message.stop_reason === "refusal") throw new Said("이 요청에는 답할 수 없어요");
    const content = kept(message.content);
    const uses = usesOf({ role: "assistant", content });
    if (message.stop_reason !== "tool_use") {
      // (calls left in an answer that ended another way were cut off or belong to a model that was replaced: none is run)
      if (uses.length || first) throw new Said("답이 중간에 끊겼어요. 다시 물어봐 주세요");
      msgs.push({ role: "assistant", content });
      return null;
    }
    msgs.push({ role: "assistant", content });
    const checked = uses.map((u) => check(u, ctx));
    const acts = checked.filter((c) => c.kind === "act");
    // every change it asked for can be made: they wait for the person, all together
    if (acts.length && !checked.some((c) => c.kind === "bad")) return acts.map((c) => c.line);
    msgs.push({
      role: "user",
      content: uses.map((u, i) => {
        const c = checked[i];
        return c.kind === "read" ? result(u, c.text) : c.kind === "bad" ? result(u, c.why, true) : result(u, "함께 요청한 다른 변경을 할 수 없어서 이것도 하지 않았어요. 고쳐서 다시 요청해요", true);
      }),
    });
  }
  // it kept looking things up: what it wrote so far stands, and the conversation can go on from the results
  if (!said) throw new Said("답을 끝내지 못했어요. 다시 물어봐 주세요");
  return null;
}
