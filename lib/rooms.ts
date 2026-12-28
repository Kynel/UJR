export type Studio = { name: string; slug: string; naver: string; kakao: string; usual: boolean };
export type Room = { id: string; name: string; label: string; studio: number; price: string; biz: string; item: string };
export type Band = { id: string; name: string; studios: number[]; hours: [number, number] };

/**
 * Each studio: its full name (as it reads on its Naver booking page and on the maps), its name in the shared message's
 * map links (/kakao/soundcity, /naver/soundcity: app/kakao, app/naver), its place on Naver Map and on Kakao Map (matched
 * by address), and whether the filter starts with it switched on (a fallback choice starts switched off).
 */
export const STUDIOS: Studio[] = [
  { name: "비트허브 스튜디오", slug: "beathub", naver: "2088859270", kakao: "1044980254", usual: true }, // 효령로33길 59
  { name: "사운드시티합주실 방배점", slug: "soundcity", naver: "2043308043", kakao: "1850378459", usual: true }, // 효령로31길 48
  { name: "비쥬합주실 방배역점", slug: "bijou", naver: "1576796801", kakao: "365744019", usual: false }, // 방배로 60
  // 홍대입구역
  { name: "그라운드합주실 본점", slug: "ground", naver: "1683336842", kakao: "1747937001", usual: true }, // 양화로 147
  { name: "사운드시티 합주실 홍대역점", slug: "soundcity-hongdae", naver: "1430592729", kakao: "1910390444", usual: true }, // 양화로 156
  { name: "호랑이 합주실", slug: "horangi", naver: "1267280493", kakao: "991265453", usual: true }, // 월드컵북로6길 57
  { name: "그라운드합주실 홍대1호점", slug: "ground-hongdae", naver: "36305356", kakao: "1127214076", usual: true }, // 월드컵북로 49
  // 합정역
  { name: "사운드시티 합주실 합정 본점", slug: "soundcity-hapjeong", naver: "36154468", kakao: "26825771", usual: true }, // 잔다리로 35
  { name: "그라운드합주실 합정1호점", slug: "ground-hapjeong", naver: "244676732", kakao: "1829238544", usual: true }, // 양화로10길 49
  { name: "웨이브랩 합주실 1호점", slug: "wavelab", naver: "37468243", kakao: "27436593", usual: true }, // 양화로 73-1
  { name: "웨이브랩 합주실 2호점", slug: "wavelab-2", naver: "2054683399", kakao: "2074511480", usual: true }, // 월드컵로 37
];
export const naverMap = (studio: number) => `https://map.naver.com/p/entry/place/${STUDIOS[studio].naver}`;
export const kakaoMap = (studio: number) => `https://map.kakao.com/link/map/${STUDIOS[studio].kakao}`;
export const studioOf = (slug: string) => STUDIOS.findIndex((s) => s.slug === slug);

/**
 * The bands that use the site, each with the studios it rehearses in and the hours it rehearses (from, to).
 * A band's id is also its address: /niwaka.
 */
export const BANDS: Band[] = [
  { id: "ujr", name: "UJR", studios: [0, 1, 2], hours: [19, 21] },
  { id: "niwaka", name: "NIWAKA", studios: [3, 4, 5, 6, 7, 8, 9, 10], hours: [20, 22] },
];
export const bandOf = (id: unknown) => BANDS.find((b) => b.id === id) ?? null;
export const roomsOf = (band: Band) => ROOMS.filter((r) => band.studios.includes(r.studio));
/** A band's rehearsal hours as they are shown ("19:00–21:00"), and as the rooms' free evenings are kept under ("19-21"). */
export const hoursText = (band: Band) => `${band.hours[0]}:00–${band.hours[1]}:00`;
export const hoursKey = (band: Band) => band.hours.join("-");
/** Where the time a band's rooms were last brought up to date is kept (meta). UJR's is under the first name, from before there were bands. */
export const polledKey = (band: Band) => (band.id === "ujr" ? "polled_at" : `polled_at:${band.id}`);

/**
 * The message the leader shares to the group chat once a rehearsal is booked: when, where, and the studio on both maps.
 * The map links go through this site, so the chat shows no preview card for them (lib/maplink.ts).
 */
export function notice(band: Band, date: string, r: Room | undefined, site: string): string {
  const s = r && STUDIOS[r.studio];
  return [
    `🎸 ${band.name} 합주 일정`,
    `${date} ${hoursText(band)}`,
    ...(r && s ? [r.label ? `${s.name} · ${r.label}` : s.name, "", "카카오맵", `${site}/kakao/${s.slug}`, "네이버 지도", `${site}/naver/${s.slug}`] : []),
    "",
    `${site}/${band.id}`,
  ].join("\n");
}

/** A room is shown by its studio's full name, followed by the room where the studio has more than one. */
const room = (id: string, studio: number, label: string, price: string, biz: string, item: string): Room => ({
  id,
  name: label ? `${STUDIOS[studio].name} ${label}` : STUDIOS[studio].name,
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
  // Around Hongdae: the rooms a whole band fits in (the studios' one-person practice rooms and their smallest rooms are left out)
  room("gm-s", 3, "S룸", "22,000원", "1061592", "5587861"),
  room("gm-a1", 3, "A1", "18,000원", "1061592", "5588402"),
  room("gm-a2", 3, "A2", "17,000원", "1061592", "5588476"),
  room("gm-a3", 3, "A3", "17,000원", "1061592", "5588707"),
  room("gm-b1", 3, "B1", "16,000원", "1061592", "5588783"),
  room("gm-b2", 3, "B2", "15,000원", "1061592", "5588817"),
  room("gm-c", 3, "C", "14,000원", "1061592", "5588835"),
  room("gm-d", 3, "D", "13,000원", "1061592", "5588869"),
  room("gm-e", 3, "E", "12,000원", "1061592", "5588887"),
  room("ch-1", 4, "Room 1", "18,000원", "1410283", "6747150"),
  room("ch-2", 4, "Room 2", "18,000원", "1410283", "6747154"),
  room("ch-3", 4, "Room 3", "18,000원", "1410283", "6747157"),
  room("ch-4", 4, "Room 4", "18,000원", "1410283", "6747158"),
  room("ch-5", 4, "Room 5", "18,000원", "1410283", "6747167"),
  room("hr-1", 5, "호랑이 1", "20,000원", "1062791", "5592935"),
  room("hr-2", 5, "호랑이 2", "17,000원", "1062791", "5606830"),
  room("hr-3", 5, "호랑이 3", "17,000원", "1062791", "5606836"),
  room("gh-s", 6, "S룸", "19,000원", "329314", "6651547"),
  room("gh-a", 6, "A룸", "17,000원", "329314", "6651549"),
  room("gh-b", 6, "B룸", "16,000원", "329314", "6651550"),
  room("gh-c", 6, "C룸", "14,000원", "329314", "6651551"),
  room("gh-d", 6, "D룸", "12,000원", "329314", "6651554"),
  room("gh-e", 6, "E룸", "11,000원", "329314", "6646547"),
  room("cj-l", 7, "Live Room", "25,000원", "1033058", "5933800"),
  room("cj-a", 7, "Room A", "20,000원", "1033058", "5486389"),
  room("cj-b", 7, "Room B", "20,000원", "1033058", "5486506"),
  room("cj-c", 7, "Room C", "18,000원", "1033058", "5486549"),
  room("cj-d", 7, "Room D", "14,000원", "1033058", "5486609"),
  room("cj-e", 7, "Room E", "14,000원", "1033058", "5486623"),
  room("gj-s", 8, "S룸", "22,000원", "331813", "3361583"),
  room("gj-a", 8, "A룸", "16,000원", "331813", "3361594"),
  room("gj-b", 8, "B룸", "14,000원", "331813", "3361595"),
  room("gj-c", 8, "C룸", "14,000원", "331813", "3361597"),
  room("w1-r1", 9, "R1룸", "20,000원", "70462", "5521127"),
  room("w1-r2", 9, "R2룸", "20,000원", "70462", "5521162"),
  room("w1-a", 9, "A룸", "17,000원", "70462", "5521202"),
  room("w2-r1", 10, "R1", "22,000원", "1415457", "6761289"),
  room("w2-r2", 10, "R2", "22,000원", "1415457", "6761302"),
  room("w2-r3", 10, "R3", "22,000원", "1415457", "6761435"),
  room("w2-r4", 10, "R4", "22,000원", "1415457", "6761441"),
];

/** The room's Naver booking page, open on `day` with the band's hours already picked (when those hours are still free). */
export const bookUrl = (band: Band, r: Room, day: string) => {
  const at = (hour: number) => encodeURIComponent(`${day}T${hour}:00:00+09:00`);
  return `https://booking.naver.com/booking/10/bizes/${r.biz}/items/${r.item}?startDate=${day}&startDateTime=${at(band.hours[0])}&endDateTime=${at(band.hours[1])}`;
};

export const RANGE_DAYS = 56;

/** Whether `d` is one of the days the calendar shows (YYYY-MM-DD, from today in Korea to the end of the range). */
export const inRange = (d: unknown): d is string => typeof d === "string" && Array.from({ length: RANGE_DAYS }, (_, i) => kstDay(i)).includes(d);

/** YYYY-MM-DD in Korea time, `offset` days from today. */
export function kstDay(offset = 0): string {
  const d = new Date(Date.now() + 9 * 3600_000 + offset * 86400_000);
  return d.toISOString().slice(0, 10);
}
