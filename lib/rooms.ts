export type Room = { id: string; name: string; short: string; studio: 0 | 1; price: string; biz: string; item: string };

export const STUDIOS = ["비트허브 스튜디오", "사운드시티 방배점"] as const;
export const STUDIO_SHORT = ["비트허브", "사운드시티"] as const;

export const ROOMS: Room[] = [
  { id: "bh", name: "비트허브 합주실", short: "비트허브", studio: 0, price: "20,000원", biz: "1581295", item: "7462134" },
  { id: "sr", name: "사운드시티 Room R", short: "사운드시티", studio: 1, price: "23,000원", biz: "1593535", item: "7422862" },
  { id: "ss", name: "사운드시티 Room S", short: "사운드시티", studio: 1, price: "21,000원", biz: "1593535", item: "7422866" },
];

export const bookUrl = (r: Room) => `https://booking.naver.com/booking/10/bizes/${r.biz}/items/${r.item}`;

export const RANGE_DAYS = 56;

/** YYYY-MM-DD in Korea time, `offset` days from today. */
export function kstDay(offset = 0): string {
  const d = new Date(Date.now() + 9 * 3600_000 + offset * 86400_000);
  return d.toISOString().slice(0, 10);
}
