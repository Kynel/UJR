import { ROOMS, RANGE_DAYS, kstDay, type Room } from "./rooms";

const QUERY = `query hourlySchedule($scheduleParams: ScheduleParams){ schedule(input:$scheduleParams){ bizItemSchedule{ hourly{ unitStartTime unitBookingCount unitStock isBusinessDay isSaleDay isUnitSaleDay isUnitBusinessDay } } } }`;

type Unit = {
  unitStartTime: string;
  unitBookingCount: number;
  unitStock: number;
  isBusinessDay: boolean;
  isSaleDay: boolean;
  isUnitSaleDay: boolean;
  isUnitBusinessDay: boolean;
};

/** For one room: day -> whether every unit in 19:00–21:00 can be booked. */
async function pollRoom(room: Room, from: string, to: string, signal: AbortSignal): Promise<Map<string, boolean>> {
  const res = await fetch("https://booking.naver.com/graphql?opName=hourlySchedule", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      referer: `https://booking.naver.com/booking/10/bizes/${room.biz}`,
      origin: "https://booking.naver.com",
    },
    body: JSON.stringify({
      operationName: "hourlySchedule",
      query: QUERY,
      variables: {
        scheduleParams: {
          businessId: room.biz,
          businessTypeId: 10,
          bizItemId: room.item,
          startDateTime: `${from}T00:00:00`,
          endDateTime: `${to}T23:59:59`,
        },
      },
    }),
    cache: "no-store",
    signal,
  });
  if (!res.ok) throw new Error(`naver ${room.id}: HTTP ${res.status} ${(await res.text()).slice(0, 80)}`);
  const json = await res.json();
  const hourly: Unit[] | null = json?.data?.schedule?.bizItemSchedule?.hourly ?? null;
  if (!hourly) throw new Error(`naver ${room.id}: no schedule in response`);

  const seen = new Map<string, { n: number; ok: boolean }>();
  for (const u of hourly) {
    const [day, time] = u.unitStartTime.split(" ");
    const hour = Number(time.slice(0, 2));
    if (hour < 19 || hour >= 21) continue;
    const free = u.unitBookingCount < u.unitStock && u.isUnitSaleDay && u.isUnitBusinessDay && u.isSaleDay && u.isBusinessDay;
    const cur = seen.get(day) ?? { n: 0, ok: true };
    seen.set(day, { n: cur.n + 1, ok: cur.ok && free });
  }
  const out = new Map<string, boolean>();
  for (let i = 0; i < RANGE_DAYS; i++) {
    const day = kstDay(i);
    const s = seen.get(day);
    out.set(day, !!s && s.n > 0 && s.ok);
  }
  return out;
}

/**
 * Every room's evenings across the range. A room Naver does not answer for in time is left out, with its reason in
 * `failed`, so the rooms that did answer are still brought up to date (the left-out room keeps what it had).
 */
export async function pollAll(wait = 25_000): Promise<{ rows: { room: string; day: string; open: boolean }[]; failed: { room: string; reason: string }[] }> {
  const from = kstDay(0);
  const to = kstDay(RANGE_DAYS - 1);
  const signal = AbortSignal.timeout(wait); // all the rooms together, within the function's time limit
  // one request at a time: Naver rejects bursts
  const rows: { room: string; day: string; open: boolean }[] = [];
  const failed: { room: string; reason: string }[] = [];
  // a different room goes first every half hour: when Naver is slow and time runs out, it is not always the same rooms that miss out
  const first = Math.floor(Date.now() / 1_800_000) % ROOMS.length;
  for (const r of [...ROOMS.slice(first), ...ROOMS.slice(0, first)]) {
    try {
      // one room that stalls gives up on its own, leaving time for the rooms after it
      const m = await pollRoom(r, from, to, AbortSignal.any([signal, AbortSignal.timeout(8_000)]));
      for (const [day, open] of m) rows.push({ room: r.id, day, open });
    } catch (e) {
      const reason = e instanceof Error && e.message.startsWith("naver ") ? e.message : `naver ${r.id}: ${e instanceof Error ? e.name : String(e)}`;
      failed.push({ room: r.id, reason });
    }
  }
  return { rows, failed };
}
