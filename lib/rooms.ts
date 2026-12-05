export type Room = { id: string; name: string; studio: 0 | 1 | 2; price: string; biz: string; item: string };

/** Each studio's full name, as it reads on its Naver booking page and on the maps. */
export const STUDIOS = ["비트허브 스튜디오", "사운드시티합주실 방배점", "비쥬합주실 방배역점"] as const;

/** Where each studio is: its place on Naver Map and on Kakao Map (matched by address: 효령로33길 59, 효령로31길 48, 방배로 60). */
const PLACES = [
  ["2088859270", "1044980254"],
  ["2043308043", "1850378459"],
  ["1576796801", "365744019"],
] as const;
export const naverMap = (studio: number) => `https://map.naver.com/p/entry/place/${PLACES[studio][0]}`;
export const kakaoMap = (studio: number) => `https://map.kakao.com/link/map/${PLACES[studio][1]}`;

/** A room is shown by its studio's full name, followed by the room where the studio has more than one. */
const room = (id: string, studio: Room["studio"], label: string, price: string, biz: string, item: string): Room => ({
  id,
  name: label ? `${STUDIOS[studio]} ${label}` : STUDIOS[studio],
  studio,
  price,
  biz,
  item,
});

export const ROOMS: Room[] = [
  room("bh", 0, "", "20,000원", "1581295", "7462134"),
  room("sr", 1, "Room R", "23,000원", "1593535", "7422862"),
  room("ss", 1, "Room S", "21,000원", "1593535", "7422866"),
  room("b1", 2, "1번룸", "17,000원", "1227688", "6150469"),
  room("b2", 2, "2번룸", "17,000원", "1227688", "6150491"),
  room("b3", 2, "3번룸", "17,000원", "1227688", "6150504"),
  room("b4", 2, "4번룸", "17,000원", "1227688", "6150566"),
  room("b5", 2, "5번룸", "15,000원", "1227688", "7041190"),
  room("b6", 2, "6번룸", "15,000원", "1227688", "7041191"),
  room("b7", 2, "7번룸", "14,000원", "1227688", "7041192"),
  room("b8", 2, "8번룸", "12,000원", "1227688", "7041193"),
];

export const bookUrl = (r: Room) => `https://booking.naver.com/booking/10/bizes/${r.biz}/items/${r.item}`;

export const RANGE_DAYS = 56;

/** YYYY-MM-DD in Korea time, `offset` days from today. */
export function kstDay(offset = 0): string {
  const d = new Date(Date.now() + 9 * 3600_000 + offset * 86400_000);
  return d.toISOString().slice(0, 10);
}
