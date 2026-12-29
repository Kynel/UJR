import { connection } from "next/server";
import { failed } from "@/lib/db";
import { bandOf } from "@/lib/rooms";
import { readState } from "@/lib/state";

/** One band's schedule: /api/state?band=niwaka. (A page from before there were bands asks without one, and means UJR.) */
export async function GET(request: Request) {
  await connection(); // read at request time, never while building
  const band = bandOf(new URL(request.url).searchParams.get("band") ?? "ujr");
  if (!band) return Response.json({ error: "밴드를 찾지 못했어요" }, { status: 404 });
  try {
    // chat: whether the assistant can be offered (it needs the owner's Claude API key on the server)
    return Response.json({ ...(await readState(band)), chat: !!process.env.ANTHROPIC_API_KEY });
  } catch (e) {
    return failed(e);
  }
}
