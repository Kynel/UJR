export type Room = { id: string; name: string; short: string; studio: 0 | 1 | 2; price: string; biz: string; item: string };

export const STUDIOS = ["비트허브 스튜디오", "사운드시티 방배점", "비쥬합주실 방배역점"] as const;
export const STUDIO_SHORT = ["비트허브", "사운드시티", "비쥬"] as const;

export const ROOMS: Room[] = [
  { id: "bh", name: "비트허브 합주실", short: "비트허브", studio: 0, price: "20,000원", biz: "1581295", item: "7462134" },
  { id: "sr", name: "사운드시티 Room R", short: "사운드시티", studio: 1, price: "23,000원", biz: "1593535", item: "7422862" },
  { id: "ss", name: "사운드시티 Room S", short: "사운드시티", studio: 1, price: "21,000원", biz: "1593535", item: "7422866" },
  { id: "b1", name: "비쥬 1번룸", short: "비쥬", studio: 2, price: "17,000원", biz: "1227688", item: "6150469" },
  { id: "b2", name: "비쥬 2번룸", short: "비쥬", studio: 2, price: "17,000원", biz: "1227688", item: "6150491" },
  { id: "b3", name: "비쥬 3번룸", short: "비쥬", studio: 2, price: "17,000원", biz: "1227688", item: "6150504" },
  { id: "b4", name: "비쥬 4번룸", short: "비쥬", studio: 2, price: "17,000원", biz: "1227688", item: "6150566" },
  { id: "b5", name: "비쥬 5번룸", short: "비쥬", studio: 2, price: "15,000원", biz: "1227688", item: "7041190" },
  { id: "b6", name: "비쥬 6번룸", short: "비쥬", studio: 2, price: "15,000원", biz: "1227688", item: "7041191" },
  { id: "b7", name: "비쥬 7번룸", short: "비쥬", studio: 2, price: "14,000원", biz: "1227688", item: "7041192" },
  { id: "b8", name: "비쥬 8번룸", short: "비쥬", studio: 2, price: "12,000원", biz: "1227688", item: "7041193" },
];

export const bookUrl = (r: Room) => `https://booking.naver.com/booking/10/bizes/${r.biz}/items/${r.item}`;

export const RANGE_DAYS = 56;

/** YYYY-MM-DD in Korea time, `offset` days from today. */
export function kstDay(offset = 0): string {
  const d = new Date(Date.now() + 9 * 3600_000 + offset * 86400_000);
  return d.toISOString().slice(0, 10);
}
