export type Room = { id: string; name: string; label: string; studio: 0 | 1 | 2; price: string; biz: string; item: string };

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

/** How to find each studio, as its Naver booking page puts it. */
const FIND = [
  { address: "서울 서초구 효령로33길 59", way: "방배역 4번 출구 → e편한세상아파트 앞 지니헤어 건물 → 미용실 옆 오른쪽 통로로 지하", phone: "010-2979-4901" },
  { address: "서울 서초구 효령로31길 48", way: "방배역 3번 출구 → 올리브영 골목 → 이마트24 삼거리에서 내방역 방향 100m → 교촌치킨 건물 지하 1층", phone: "010-3036-1636" },
  { address: "서울 서초구 방배로 60", way: "방배역 1번 출구 → 직진 1분 → 광찬빌딩(1층 서점·미술학원) 지하 1층", phone: "010-2439-2028" },
] as const;

/**
 * The message the leader shares to the group chat once a rehearsal is booked: when, where, and how to get there.
 * KakaoTalk previews the first link in a message, and a Kakao Map place page previews as a map of the studio
 * with its name and address, so that link comes first.
 */
export function notice(date: string, r: Room, site: string): string {
  const f = FIND[r.studio];
  return [
    "🎸 UJR 합주 확정",
    `${date} 19:00–21:00`,
    r.label ? `${STUDIOS[r.studio]} · ${r.label}` : STUDIOS[r.studio],
    "",
    `📍 ${f.address}`,
    `🚇 ${f.way}`,
    `📞 ${f.phone}`,
    "",
    "카카오맵",
    `https://place.map.kakao.com/${PLACES[r.studio][1]}`,
    "네이버 지도",
    naverMap(r.studio),
    "",
    site,
  ].join("\n");
}

/** A room is shown by its studio's full name, followed by the room where the studio has more than one. */
const room = (id: string, studio: Room["studio"], label: string, price: string, biz: string, item: string): Room => ({
  id,
  name: label ? `${STUDIOS[studio]} ${label}` : STUDIOS[studio],
  label,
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
