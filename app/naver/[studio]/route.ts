import { onward } from "@/lib/maplink";
import { naverMap, studioOf } from "@/lib/rooms";

/** /naver/soundcity: the studio on Naver Map, without a preview card in the group chat (lib/maplink.ts). */
export async function GET(request: Request, { params }: { params: Promise<{ studio: string }> }) {
  const i = studioOf((await params).studio);
  return onward(request, i < 0 ? null : naverMap(i));
}

export const HEAD = GET;
