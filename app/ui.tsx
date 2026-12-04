"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ROOMS, STUDIOS, STUDIO_SHORT, bookUrl } from "@/lib/rooms";

type Member = { id: string; name: string; icon: string; is_leader: boolean };
type State = {
  today: string;
  members: Member[];
  availability: { member_id: string; day: string }[];
  slots: { room: string; day: string; open: boolean }[];
  rehearsals: { day: string; room: string }[];
  polledAt: string | null;
};

const RANGE = 56;
const WD = ["일", "월", "화", "수", "목", "금", "토"];
const INSTRUMENTS: [string, string][] = [
  ["mic", "보컬"],
  ["guitar", "기타"],
  ["bass", "베이스"],
  ["drum", "드럼"],
  ["keys", "키보드"],
];
/* Icons: Lucide (ISC License) */
const ICON: Record<string, string> = {
  mic: '<path d="m11 7.601-5.994 8.19a1 1 0 0 0 .1 1.298l.817.818a1 1 0 0 0 1.314.087L15.09 12"/><path d="M16.5 21.174C15.5 20.5 14.372 20 13 20c-2.058 0-3.928 2.356-6 2s-2.775-3.369-1.5-4.5"/><circle cx="16" cy="7" r="5"/>',
  guitar:
    '<path d="m11.9 12.1 4.514-4.514"/><path d="M20.1 2.3a1 1 0 0 0-1.4 0l-1.114 1.114A2 2 0 0 0 17 4.828v1.344a2 2 0 0 1-.586 1.414A2 2 0 0 1 17.828 7h1.344a2 2 0 0 0 1.414-.586L21.7 5.3a1 1 0 0 0 0-1.4z"/><path d="m6 16 2 2"/><path d="M8.23 9.85A3 3 0 0 1 11 8a5 5 0 0 1 5 5 3 3 0 0 1-1.85 2.77l-.92.38A2 2 0 0 0 12 18a4 4 0 0 1-4 4 6 6 0 0 1-6-6 4 4 0 0 1 4-4 2 2 0 0 0 1.85-1.23z"/>',
  bass: '<path d="m12.172 11.828 4.242-4.242"/><path d="M16.414 7.586A2 2 0 0 0 17 6.172V5a2 2 0 0 1 1.177-1.823L20.59 2.09a1 1 0 0 1 1.32 1.32l-1.088 2.412A2 2 0 0 1 19 7h-1a2 2 0 0 0-1.586.586"/><path d="m6 16 2 2"/><path d="M8.23 9.85a3 3 0 0 1 1.28-1.454 1 1 0 0 1 1.496.815 4 4 0 0 0 3.783 3.783 1 1 0 0 1 .815 1.496 3 3 0 0 1-1.454 1.28l-.92.38A2 2 0 0 0 12 18a4 4 0 0 1-4 4 6 6 0 0 1-6-6 4 4 0 0 1 4-4 2 2 0 0 0 1.85-1.23z"/>',
  drum: '<path d="m2 2 8 8"/><path d="m22 2-8 8"/><ellipse cx="12" cy="9" rx="10" ry="5"/><path d="M7 13.4v7.9"/><path d="M12 14v8"/><path d="M17 13.4v7.9"/><path d="M2 9v8a10 5 0 0 0 20 0V9"/>',
  keys: '<path d="M10 13v4"/><path d="M14 13v4"/><path d="M18 13v4"/><path d="M2 13h20"/><path d="M22 11.5A3.5 3.5 0 0 0 18.5 8a3.52 3.52 0 0 1-3.173-2A7 7 0 0 0 2 9v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2z"/><path d="M6 13v4"/>',
  edit: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  fwd: '<path d="m9 18 6-6-6-6"/>',
  share: '<path d="M12 2v13"/><path d="m16 6-4-4-4 4"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  filter:
    '<path d="M10 5H3"/><path d="M12 19H3"/><path d="M14 3v4"/><path d="M16 17v4"/><path d="M21 12h-9"/><path d="M21 19h-5"/><path d="M21 5h-7"/><path d="M8 10v4"/><path d="M8 12H3"/>',
};

function Icon({ name, size = 22, sw = 1.8, spin = false }: { name: string; size?: number; sw?: number; spin?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={spin ? { animation: "spin 0.6s linear infinite" } : undefined}
      dangerouslySetInnerHTML={{ __html: ICON[name] ?? "" }}
    />
  );
}

/* ---------- dates (all days are YYYY-MM-DD, Korea time) ---------- */
const parse = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const addDays = (day: string, n: number) => new Date(parse(day).getTime() + n * 86400_000).toISOString().slice(0, 10);
const diffDays = (a: string, b: string) => Math.round((parse(a).getTime() - parse(b).getTime()) / 86400_000);
const fmt = (day: string, long: boolean) => {
  const d = parse(day);
  const w = WD[d.getUTCDay()];
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${long ? `${w}요일` : `(${w})`}`;
};

/* ---------- haptics ---------- */
function haptic() {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(8);
      return;
    }
  } catch {}
}

/**
 * A button with a real switch control laid over it. iOS Safari has no vibrate() and only
 * ticks when a finger lands directly on a native switch, so the tap goes through one.
 */
function Btn({ children, ...rest }: React.ComponentProps<"button">) {
  return (
    <button {...rest}>
      {children}
      <label className="hx" aria-hidden="true">
        <input type="checkbox" tabIndex={-1} {...{ switch: "" }} onClick={(e) => e.stopPropagation()} />
      </label>
    </button>
  );
}

/** Run a screen change a beat later so the press is seen before the screen moves. */
const later = (fn: () => void) => () => {
  setTimeout(fn, 120);
};

async function api(path: string, method = "GET", body?: unknown) {
  const res = await fetch(path, {
    method,
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? `요청 실패 (${res.status})`);
  return json;
}

const store = {
  get<T>(key: string, fallback: T): T {
    try {
      const v = localStorage.getItem(key);
      return v ? (JSON.parse(v) as T) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  },
};

export default function App() {
  const [data, setData] = useState<State | null>(null);
  const [meId, setMeId] = useState<string | null>(() => store.get<string | null>("ujr.me", null));
  const [screen, setScreen] = useState<"pick" | "new" | "edit" | "main">(() => (store.get<string | null>("ujr.me", null) ? "main" : "pick"));
  const [editId, setEditId] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const say = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2400);
  }, []);

  const load = useCallback(async () => {
    try {
      setData(await api("/api/state"));
    } catch (e) {
      say(e instanceof Error ? e.message : "불러오지 못했어요");
    }
  }, [say]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const onFocus = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onFocus);
    const timer = setInterval(load, 60_000);
    const onDown = (e: Event) => {
      const el = e.target as Element | null;
      if (el?.closest?.("button,a") && !el.matches(".hx input")) haptic();
    };
    document.addEventListener("click", onDown, true);
    // keep the pressed look for a moment even on a quick tap
    const onPress = (e: Event) => {
      const el = (e.target as Element | null)?.closest?.("button,a");
      if (!el) return;
      el.classList.add("pressed");
      setTimeout(() => el.classList.remove("pressed"), 220);
    };
    document.addEventListener("pointerdown", onPress, true);
    return () => {
      document.removeEventListener("visibilitychange", onFocus);
      document.removeEventListener("click", onDown, true);
      document.removeEventListener("pointerdown", onPress, true);
      clearInterval(timer);
      clearTimeout(first);
    };
  }, [load]);

  const me = data?.members.find((m) => m.id === meId) ?? null;
  // a saved profile that no longer exists sends the person back to the picker
  const view = screen === "main" && data && !me ? "pick" : screen;

  const enter = (id: string) => {
    store.set("ujr.me", id);
    setMeId(id);
    setScreen("main");
  };

  return (
    <div style={{ height: "100dvh", display: "flex", justifyContent: "center", background: "var(--bg)" }}>
      <div
        style={{
          width: "100%",
          maxWidth: 460,
          height: "100%",
          position: "relative",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          paddingTop: "env(safe-area-inset-top)",
        }}
      >
        {!data ? null : view === "pick" ? (
          <Screen key="pick"><Picker
            members={data.members}
            onPick={enter}
            onNew={() => setScreen("new")}
            onEdit={(id) => {
              setEditId(id);
              setScreen("edit");
            }}
          /></Screen>
        ) : view === "edit" && data.members.some((m) => m.id === editId) ? (
          <Screen key="edit"><NewProfile
            member={data.members.find((m) => m.id === editId)}
            onBack={() => setScreen("pick")}
            onDone={(m) => {
              setData((d) => (d ? { ...d, members: d.members.map((x) => (x.id === m.id ? m : x)) } : d));
              setScreen("pick");
            }}
            say={say}
          /></Screen>
        ) : view === "new" ? (
          <Screen key="new"><NewProfile
            onBack={() => setScreen("pick")}
            onDone={async (m) => {
              setData((d) => (d ? { ...d, members: [...d.members, m] } : d));
              enter(m.id);
            }}
            say={say}
          /></Screen>
        ) : me ? (
          <Screen key="main"><Schedule data={data} setData={setData} me={me} reload={load} say={say} onProfile={() => setScreen("pick")} /></Screen>
        ) : null}
        {toast && (
          <div
            role="status"
            className="up pop"
            style={{
              position: "absolute",
              left: 24,
              right: 24,
              bottom: "calc(28px + env(safe-area-inset-bottom))",
              padding: "14px 18px",
              borderRadius: 16,
              fontSize: 14,
              textAlign: "center",
              zIndex: 20,
            }}
          >
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <div className="screen" style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", position: "relative" }}>
      {children}
    </div>
  );
}

/* ---------- 1. profile picker ---------- */
function Picker({ members, onPick, onNew, onEdit }: { members: Member[]; onPick: (id: string) => void; onNew: () => void; onEdit: (id: string) => void }) {
  const [editing, setEditing] = useState(false);
  return (
    <div className="scroll" style={{ flex: 1, overflowY: "auto", padding: "96px 28px 32px", display: "flex", flexDirection: "column", gap: 44 }}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ fontSize: 30, fontWeight: 600, letterSpacing: -0.8 }}>UJR</div>
          <div style={{ fontSize: 16, color: "var(--sub)" }}>{editing ? "누구를 수정할까요?" : "누가 들어오나요?"}</div>
        </div>
        {members.length > 0 && (
          <Btn type="button" aria-label="프로필 수정" aria-pressed={editing} onClick={() => setEditing(!editing)} className={`t ${editing ? "sel" : "ups press"}`} style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: editing ? "var(--ink)" : "var(--sub)" }}>
            <Icon name="edit" size={17} />
          </Btn>
        )}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "28px 12px" }}>
        {members.map((m) => (
          <Btn key={m.id} type="button" onClick={later(() => (editing ? onEdit(m.id) : onPick(m.id)))} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            <span className="knob up t" style={{ width: 84, height: 84, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon name={m.icon} size={38} sw={1.4} />
            </span>
            <span style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{m.name}</span>
              <span style={{ fontSize: 12, color: "var(--meta)" }}>
                {INSTRUMENTS.find(([k]) => k === m.icon)?.[1]}
                {m.is_leader ? " · 밴드장" : ""}
              </span>
            </span>
          </Btn>
        ))}
        <Btn type="button" onClick={later(onNew)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <span className="knob in t" style={{ width: 84, height: 84, borderRadius: "50%", color: "var(--meta)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="plus" size={26} />
          </span>
          <span style={{ fontSize: 15, color: "var(--sub)" }}>추가</span>
        </Btn>
      </div>
    </div>
  );
}

/* ---------- 1-1. new profile ---------- */
function NewProfile({ member, onBack, onDone, say }: { member?: Member; onBack: () => void; onDone: (m: Member) => void; say: (m: string) => void }) {
  const [icon, setIcon] = useState(member?.icon ?? "guitar");
  const [name, setName] = useState(member?.name ?? "");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      onDone(await api("/api/members", member ? "PATCH" : "POST", { id: member?.id, name, icon }));
    } catch (e) {
      say(e instanceof Error ? e.message : "저장하지 못했어요");
      setBusy(false);
    }
  };
  return (
    <div style={{ flex: 1, padding: "16px 24px 40px", display: "flex", flexDirection: "column" }}>
      <Btn type="button" aria-label="뒤로" onClick={later(onBack)} className="ups press t" style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon name="back" size={18} sw={2} />
      </Btn>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", paddingBottom: 60 }}>
        <div style={{ fontSize: 28, fontWeight: 600, letterSpacing: -0.7 }}>{member ? "프로필 수정" : "새 프로필"}</div>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "44px 0 40px" }}>
          {INSTRUMENTS.map(([k, label]) => {
            const on = icon === k;
            return (
              <Btn
                key={k}
                type="button"
                aria-label={label}
                aria-pressed={on}
                onClick={() => setIcon(k)}
                style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, fontSize: 12, color: on ? "var(--ink)" : "var(--meta)", fontWeight: on ? 600 : 400 }}
              >
                <span className={`knob t ${on ? "sel" : "ups"}`} style={{ width: 54, height: 54, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: on ? "var(--ink)" : "var(--sub)" }}>
                  <Icon name={k} size={26} sw={1.5} />
                </span>
                {label}
              </Btn>
            );
          })}
        </div>
        <input
          type="text"
          aria-label="이름"
          placeholder="이름"
          maxLength={12}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          className="in"
          style={{ height: 58, padding: "0 22px", border: 0, borderRadius: 18, outline: "none", fontSize: 18, fontWeight: 500, color: "var(--ink)" }}
        />
        <Btn type="button" onClick={submit} disabled={!name.trim() || busy} className="prim t" style={{ marginTop: 22, height: 58, borderRadius: 18, fontSize: 16, fontWeight: 600 }}>
          {member ? "저장" : "만들기"}
        </Btn>
      </div>
    </div>
  );
}

/* ---------- 2. schedule ---------- */
function Schedule({
  data,
  setData,
  me,
  reload,
  say,
  onProfile,
}: {
  data: State;
  setData: React.Dispatch<React.SetStateAction<State | null>>;
  me: Member;
  reload: () => Promise<void>;
  say: (m: string) => void;
  onProfile: () => void;
}) {
  const today = data.today;
  const last = addDays(today, RANGE - 1);
  const [mi, setMi] = useState(0);
  const [all, setAll] = useState(false); // leader's view: who picked which day
  const [dir, setDir] = useState(0); // which way the month last moved, for the slide
  const swipe = useRef<[number, number] | null>(null);
  const [sheet, setSheet] = useState<"none" | "day" | "filter">("none");
  const [closing, setClosing] = useState(false);
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  const closeSheet = (after?: () => void) => {
    setClosing(true);
    setTimeout(() => {
      setSheet("none");
      setClosing(false);
      after?.();
    }, 260);
  };
  const [day, setDay] = useState(today);
  const [room, setRoom] = useState<string | null>(null);
  const [spin, setSpin] = useState(false);
  const [std, setStd] = useState<boolean[]>(() => {
    // the last studio is a fallback choice, so it starts switched off
    const saved = store.get<boolean[]>("ujr.std2", store.get<boolean[]>("ujr.std", []).slice(0, 2));
    return STUDIOS.map((_, i) => saved[i] ?? i < 2);
  });
  const [optional, setOptional] = useState<string[]>(() => store.get<string[]>("ujr.optional", [])); // members who do NOT have to come

  const avail = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const a of data.availability) {
      if (!m.has(a.member_id)) m.set(a.member_id, new Set());
      m.get(a.member_id)!.add(a.day);
    }
    return m;
  }, [data.availability]);
  const open = useMemo(() => new Set(data.slots.filter((s) => s.open).map((s) => `${s.room}|${s.day}`)), [data.slots]);
  const conf = useMemo(() => new Map(data.rehearsals.map((r) => [r.day, r.room])), [data.rehearsals]);

  const mine = avail.get(me.id) ?? new Set<string>();
  const openRooms = (d: string, filtered = true) => ROOMS.filter((r) => (!filtered || std[r.studio]) && open.has(`${r.id}|${d}`));
  const required = data.members.filter((m) => !optional.includes(m.id));
  const isCand = (d: string) => !conf.has(d) && openRooms(d).length > 0 && required.length > 0 && required.every((m) => avail.get(m.id)?.has(d));

  const months = useMemo(() => {
    const out: [number, number][] = [];
    for (let i = 0; i < RANGE; i++) {
      const d = parse(addDays(today, i));
      const k: [number, number] = [d.getUTCFullYear(), d.getUTCMonth()];
      if (!out.some(([y, m]) => y === k[0] && m === k[1])) out.push(k);
    }
    return out;
  }, [today]);
  const [year, month] = months[Math.min(mi, months.length - 1)];
  const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  const go = (n: number) => {
    const next = mi + n;
    if (next < 0 || next >= months.length) return;
    setDir(n);
    setMi(next);
  };
  // drag the sheet down to close it
  const sheetEl = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; t: number; dy: number } | null>(null);
  const onSheetStart = (e: React.TouchEvent) => {
    const el = sheetEl.current;
    drag.current = el && !closing && e.touches.length === 1 && el.scrollTop <= 0 ? { y: e.touches[0].clientY, t: Date.now(), dy: 0 } : null;
  };
  const onSheetMove = (e: React.TouchEvent) => {
    const d = drag.current;
    const el = sheetEl.current;
    if (!d || !el) return;
    d.dy = Math.max(0, e.touches[0].clientY - d.y);
    el.style.transition = "none";
    el.style.transform = d.dy > 4 ? `translateY(${d.dy}px)` : "";
  };
  const onSheetEnd = () => {
    const d = drag.current;
    const el = sheetEl.current;
    drag.current = null;
    if (!d || !el || d.dy <= 4) return;
    const fast = d.dy / Math.max(1, Date.now() - d.t) > 0.5;
    if (d.dy > 90 || (fast && d.dy > 30)) {
      haptic();
      closeSheet();
    } else {
      el.style.transition = "transform 0.28s cubic-bezier(0.2, 0.9, 0.3, 1)";
      el.style.transform = "";
    }
  };
  const onSwipeStart = (e: React.TouchEvent) => {
    swipe.current = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null;
  };
  const onSwipeEnd = (e: React.TouchEvent) => {
    const from = swipe.current;
    swipe.current = null;
    if (!from) return;
    const dx = e.changedTouches[0].clientX - from[0];
    const dy = e.changedTouches[0].clientY - from[1];
    if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    haptic();
    go(dx < 0 ? 1 : -1);
  };

  const toggle = async (d: string) => {
    const on = !mine.has(d);
    setData((s) =>
      s && {
        ...s,
        availability: on ? [...s.availability, { member_id: me.id, day: d }] : s.availability.filter((a) => !(a.member_id === me.id && a.day === d)),
      },
    );
    try {
      // send saves one after another so a quick on-off-on can't arrive out of order
      const send = saving.current.then(() => api("/api/availability", "POST", { memberId: me.id, day: d, on }));
      saving.current = send.catch(() => {});
      await send;
    } catch (e) {
      say(e instanceof Error ? e.message : "저장하지 못했어요");
      reload();
    }
  };

  const refresh = async () => {
    if (spin) return;
    setSpin(true);
    try {
      await api("/api/poll", "POST");
    } catch {
      say("합주실 현황을 가져오지 못했어요");
    }
    await reload();
    setSpin(false);
  };

  const liveNext = data.rehearsals.find((r) => r.day >= today) ?? null;
  // keep showing the last card while it folds away
  const [kept, setKept] = useState(liveNext);
  if (liveNext && (liveNext.day !== kept?.day || liveNext.room !== kept?.room)) setKept(liveNext);
  const next = liveNext ?? kept;
  const nextRoom = next && ROOMS.find((r) => r.id === next.room);
  const dday = next ? diffDays(next.day, today) : 0;
  const cands: string[] = [];
  for (let i = 0; i < RANGE && cands.length < 8; i++) {
    const d = addDays(today, i);
    if (isCand(d)) cands.push(d);
  }

  // rows that just dropped out of the list stay mounted while they fold away
  const [rows, setRows] = useState<{ d: string; where: string; leaving: boolean }[]>([]);
  const liveKey = cands.join(",");
  const [seenKey, setSeenKey] = useState("");
  if (liveKey !== seenKey) {
    setSeenKey(liveKey);
    const where = (d: string) => [...new Set(openRooms(d).map((r) => STUDIO_SHORT[r.studio]))].join(" · ");
    const gone = rows.filter((r) => !cands.includes(r.d)).map((r) => ({ ...r, leaving: true }));
    setRows([...cands.map((d) => ({ d, where: where(d), leaving: false })), ...gone].sort((a, b) => a.d.localeCompare(b.d)));
  }
  const anyLeaving = rows.some((r) => r.leaving);
  useEffect(() => {
    if (!anyLeaving) return;
    const t = setTimeout(() => setRows((r) => r.filter((x) => !x.leaving)), 320);
    return () => clearTimeout(t);
  }, [anyLeaving, seenKey]);

  const share = async (d: string) => {
    const r = ROOMS.find((x) => x.id === conf.get(d));
    const text = `[UJR 합주] ${fmt(d, true)} 19:00–21:00\n${r?.name ?? ""}`;
    try {
      if (navigator.share) await navigator.share({ text: `${text}\n${location.origin}` });
      else {
        await navigator.clipboard.writeText(`${text}\n${location.origin}`);
        say("복사했어요. 단톡방에 붙여넣으세요");
      }
    } catch {}
  };

  const openDay = (d: string) => {
    setDay(d);
    setRoom(null);
    setSheet("day");
  };

  // holding a day opens its sheet, whatever the day's state
  const hold = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  const held = useRef(false);
  const endHold = () => {
    if (hold.current) clearTimeout(hold.current.timer);
    hold.current = null;
  };
  const startHold = (d: string, e: React.PointerEvent) => {
    endHold();
    held.current = false;
    hold.current = {
      x: e.clientX,
      y: e.clientY,
      timer: setTimeout(() => {
        hold.current = null;
        held.current = true;
        swipe.current = null;
        haptic();
        openDay(d);
      }, 420),
    };
  };
  const moveHold = (e: React.PointerEvent) => {
    const h = hold.current;
    if (h && Math.hypot(e.clientX - h.x, e.clientY - h.y) > 8) endHold();
  };

  /* day sheet values */
  const isConf = conf.has(day);
  const out = data.members.filter((m) => !avail.get(m.id)?.has(day)).map((m) => m.name);
  const dayRooms = openRooms(day, false);
  // the leader may have booked a room already, so a full room can still be picked by them
  const pick = (me.is_leader ? ROOMS : dayRooms).find((r) => r.id === room) ?? dayRooms[0] ?? null;
  const confRoom = ROOMS.find((r) => r.id === conf.get(day));

  const confirm = async () => {
    if (!pick) return;
    const chosen = pick.id;
    closeSheet(() =>
      setData((s) => s && { ...s, rehearsals: [...s.rehearsals.filter((r) => r.day !== day), { day, room: chosen }].sort((a, b) => a.day.localeCompare(b.day)) }),
    );
    try {
      await api("/api/rehearsal", "POST", { memberId: me.id, day, room: pick.id });
    } catch (e) {
      say(e instanceof Error ? e.message : "확정하지 못했어요");
      reload();
    }
  };
  const cancel = async () => {
    closeSheet(() => setData((s) => s && { ...s, rehearsals: s.rehearsals.filter((r) => r.day !== day) }));
    try {
      await api("/api/rehearsal", "DELETE", { memberId: me.id, day });
    } catch (e) {
      say(e instanceof Error ? e.message : "취소하지 못했어요");
      reload();
    }
  };

  const knob = { width: 38, height: 38, flexShrink: 0, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" } as const;

  return (
    <>
      <Btn type="button" aria-label="프로필 바꾸기" onClick={later(onProfile)} style={{ alignSelf: "flex-start", display: "flex", alignItems: "center", gap: 10, padding: "16px 22px 8px", textAlign: "left" }}>
        <span style={{ width: 28, height: 42, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon name={me.icon} size={26} sw={1.5} />
        </span>
        <span style={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: 1.2, color: "var(--meta)" }}>UJR</span>
          <span style={{ fontSize: 17, fontWeight: 600, letterSpacing: -0.3 }}>{me.name}</span>
        </span>
      </Btn>

      <div className="scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "12px 0 calc(14px + env(safe-area-inset-bottom))" }}>
        <div className={`fold ${liveNext ? "open" : ""}`} aria-hidden={!liveNext}>
          <div style={{ overflow: "hidden", minHeight: 0 }}>
        {next && (
          <div className="up t card" style={{ margin: "10px 20px 22px", padding: "18px 16px 18px 20px", borderRadius: 22, display: "flex", alignItems: "center" }}>
            <Btn type="button" className="cardbtn" onClick={later(() => openDay(next.day))} style={{ flex: 1, display: "flex", flexDirection: "column", gap: 3, textAlign: "left" }}>
              <span style={{ fontSize: 12, color: "var(--meta)", display: "flex", alignItems: "center", gap: 9 }}>
                다음 합주
                <span style={{ padding: "2px 8px", borderRadius: 6, background: "#FFE08A", color: "var(--ink)", fontWeight: 600 }}>
                  {dday === 0 ? "D-DAY" : `D-${dday}`}
                </span>
              </span>
              <span style={{ fontSize: 19, fontWeight: 600, letterSpacing: -0.4, marginTop: 2 }}>{fmt(next.day, true)} 19:00</span>
              <span style={{ fontSize: 14, color: "var(--sub)" }}>{nextRoom?.name}</span>
            </Btn>
            <Btn type="button" aria-label="단톡방에 공유" onClick={() => share(next.day)} className="ups press t" style={{ width: 44, height: 44, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon name="share" size={20} />
            </Btn>
          </div>
        )}
          </div>
        </div>

        <div style={{ margin: "0 14px 0", display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", padding: "8px 0 12px 8px" }}>
            <div style={{ fontSize: 18, fontWeight: 600, letterSpacing: -0.4, marginRight: "auto" }}>
              {year}년 {month + 1}월
            </div>
            {me.is_leader && (
              <Btn type="button" aria-label="멤버별 되는 날 보기" aria-pressed={all} onClick={() => setAll(!all)} className={`t ${all ? "sel" : "ups press"}`} style={{ ...knob, marginRight: 12, color: all ? "var(--ink)" : "var(--meta)" }}>
                <Icon name="users" size={17} sw={1.9} />
              </Btn>
            )}
            <Btn type="button" aria-label="합주실 현황 새로고침" onClick={refresh} className="ups press t" style={{ ...knob, marginRight: 12, color: "var(--meta)" }}>
              <Icon name="refresh" size={17} sw={1.9} spin={spin} />
            </Btn>
            <Btn type="button" aria-label="이전 달" disabled={mi === 0} onClick={() => go(-1)} className="ups press t" style={{ ...knob, marginRight: 12, color: mi === 0 ? "var(--faint)" : "var(--ink)" }}>
              <Icon name="back" size={17} sw={2} />
            </Btn>
            <Btn type="button" aria-label="다음 달" disabled={mi >= months.length - 1} onClick={() => go(1)} className="ups press t" style={{ ...knob, marginRight: 6, color: mi >= months.length - 1 ? "var(--faint)" : "var(--ink)" }}>
              <Icon name="fwd" size={17} sw={2} />
            </Btn>
          </div>
          <div onTouchStart={onSwipeStart} onTouchEnd={onSwipeEnd} style={{ display: "flex", flexDirection: "column", touchAction: "pan-y", overflow: "hidden", margin: "0 -8px", padding: "0 8px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", paddingBottom: 4, fontSize: 12, color: "var(--meta)", textAlign: "center" }}>
            {WD.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>
          <div key={`${year}-${month}`} className={dir > 0 ? "slide-l" : dir < 0 ? "slide-r" : "fade"} style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gridTemplateRows: "repeat(6, 48px)" }}>
            {Array.from({ length: first }, (_, i) => (
              <div key={`p${i}`} />
            ))}
            {Array.from({ length: count }, (_, i) => {
              const d = `${year}-${String(month + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
              const inR = d >= today && d <= last;
              const isC = conf.has(d);
              const everyone = data.members.length > 0 && data.members.every((m) => avail.get(m.id)?.has(d));
              const on = inR && (all ? everyone : mine.has(d));
              const cls = !inR ? "" : isC ? "conf" : on ? "sel" : "ups";
              const faint = !inR || (!isC && !on && openRooms(d).length === 0);
              return (
                <Btn
                  key={d}
                  type="button"
                  aria-label={`${month + 1}월 ${i + 1}일`}
                  aria-pressed={on}
                  disabled={!inR}
                  onPointerDown={(e) => startHold(d, e)}
                  onPointerMove={moveHold}
                  onPointerUp={endHold}
                  onPointerCancel={endHold}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={() => {
                    if (held.current) held.current = false;
                    else if (isC || all) openDay(d);
                    else toggle(d);
                  }}
                  style={{ height: 48, display: "flex", alignItems: "center", justifyContent: "center" }}
                >
                  <span
                    className={`knob t ${cls}`}
                    style={{ width: 34, height: 34, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, color: faint ? "var(--faint)" : "var(--ink)", fontWeight: isC || on ? 600 : 500 }}
                  >
                    {i + 1}
                  </span>
                  {all && inR && (
                    <span className="fade" style={{ position: "absolute", left: 0, right: 0, bottom: 0, display: "flex", justifyContent: "center", gap: 2 }}>
                      {data.members.map((m) => (
                        <span key={m.id} style={{ width: 4, height: 4, borderRadius: "50%", background: avail.get(m.id)?.has(d) ? "var(--ink)" : "#D6D3CC" }} />
                      ))}
                    </span>
                  )}
                </Btn>
              );
            })}
          </div>
          </div>
          {all ? (
            <div key="all" className="fade" style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 8px 0", minHeight: 24, fontSize: 12, color: "var(--meta)" }}>
              <span style={{ display: "flex", gap: 2, flexShrink: 0 }}>
                {data.members.map((m) => (
                  <span key={m.id} style={{ width: 4, height: 4, borderRadius: "50%", background: "var(--ink)" }} />
                ))}
              </span>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{data.members.map((m) => m.name).join(" · ")}</span>
            </div>
          ) : (
          <div key="mine" className="fade" style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 8px 0", minHeight: 24, fontSize: 12, color: "var(--meta)" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <span style={{ width: 14, height: 14, borderRadius: "50%", background: "#D9D6CF", boxShadow: "inset 1.5px 1.5px 2px #A9A69F, inset -1.5px -1.5px 2px #FFFFFF" }} />
              내가 되는 날
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#FFD866" }} />
              합주
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ color: "var(--faint)", fontSize: 13 }}>12</span>방 없음
            </span>
          </div>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", padding: "22px 0 12px 22px" }}>
          <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: -0.3, marginRight: "auto" }}>합주 가능한 날</div>
          <Btn type="button" aria-label="필터" onClick={later(() => setSheet("filter"))} className="ups press t" style={{ ...knob, marginRight: 20 }}>
            <Icon name="filter" size={18} />
          </Btn>
        </div>
        <div style={{ display: "flex", flexDirection: "column", padding: "2px 20px 10px" }}>
          {rows.map(({ d, where, leaving }) => (
            <Btn
              key={d}
              type="button"
              disabled={leaving}
              onClick={later(() => openDay(d))}
              className={`ups press t ${leaving ? "leave" : "pop"}`}
              style={{ height: 64, flexShrink: 0, marginBottom: 14, padding: "0 14px 0 18px", borderRadius: 18, display: "flex", alignItems: "center", gap: 10, textAlign: "left" }}
            >
              <span style={{ display: "flex", flexDirection: "column", gap: 1, marginRight: "auto" }}>
                <span style={{ fontSize: 16, fontWeight: 500 }}>{fmt(d, false)}</span>
                <span style={{ fontSize: 13, color: "var(--meta)" }}>{where}</span>
              </span>
              <span style={{ color: "var(--faint)", display: "flex" }}>
                <Icon name="fwd" size={18} sw={2} />
              </span>
            </Btn>
          ))}
          {rows.length === 0 && <div className="fade" style={{ padding: "6px 4px", fontSize: 14, color: "var(--meta)" }}>아직 없어요</div>}
        </div>
      </div>

      {sheet !== "none" && (
        <>
          <button
            type="button"
            aria-label="닫기"
            onClick={() => {
              // lifting the finger after a hold lands here; that is not a tap to close
              if (held.current) held.current = false;
              else closeSheet();
            }} className={`scrim ${closing ? "closing" : ""}`} style={{ position: "absolute", inset: 0, background: "rgba(30,28,24,0.32)", cursor: "default" }} />
          <div
            ref={sheetEl}
            onTouchStart={onSheetStart}
            onTouchMove={onSheetMove}
            onTouchEnd={onSheetEnd}
            onTouchCancel={onSheetEnd}
            className={`sheet ${closing ? "closing" : ""}`}
            style={{ position: "absolute", left: 0, right: 0, bottom: 0, background: "var(--bg)", borderRadius: "28px 28px 0 0", padding: "10px 20px calc(24px + env(safe-area-inset-bottom))", display: "flex", flexDirection: "column", gap: sheet === "day" ? 14 : 0, maxHeight: "86%", overflowY: "auto", overscrollBehavior: "contain" }}
          >
            <div style={{ alignSelf: "center", width: 36, height: 4, borderRadius: 2, background: "#D9D7D2", flexShrink: 0 }} />
            {sheet === "day" ? (
              <>
                <div style={{ display: "flex", flexDirection: "column", gap: 3, paddingTop: 6 }}>
                  <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: -0.4 }}>{fmt(day, true)}</div>
                  <div style={{ fontSize: 14, color: "var(--sub)" }}>
                    19:00–21:00 · {isConf ? `${confRoom?.name ?? ""} 확정` : out.length === 0 ? `${data.members.length}명 모두 가능` : `${out.join(", ")} 불가`}
                  </div>
                </div>
                {!isConf && (
                  <div style={{ display: "flex", flexDirection: "column", paddingBottom: 4 }}>
                    {!me.is_leader && dayRooms.length === 0 && <div style={{ height: 54, padding: "0 4px", display: "flex", alignItems: "center", fontSize: 15, color: "var(--meta)" }}>빈 방이 없어요</div>}
                    {/* free rooms first; full ones are only listed for the leader, who may have booked one */}
                    {[...dayRooms, ...(me.is_leader ? ROOMS.filter((r) => !dayRooms.includes(r)) : [])].map((r) => {
                      const isOpen = open.has(`${r.id}|${day}`);
                      const can = isOpen || me.is_leader;
                      const on = can && pick?.id === r.id;
                      return (
                        <Btn
                          key={r.id}
                          type="button"
                          aria-pressed={on}
                          disabled={!can}
                          onClick={() => setRoom(r.id)}
                          style={{ height: 54, padding: "0 4px", display: "flex", alignItems: "center", gap: 8, textAlign: "left", fontSize: 16, color: isOpen || on ? "var(--ink)" : "var(--faint)", fontWeight: on ? 600 : 400 }}
                        >
                          <span className={can ? `knob t ${on ? "sel" : "ups"}` : ""} style={{ width: 26, height: 26, borderRadius: "50%", flexShrink: 0 }} />
                          <span style={{ marginRight: "auto", paddingLeft: 8 }}>{r.name}</span>
                          <span style={{ fontSize: 14 }}>{isOpen ? r.price : "마감"}</span>
                        </Btn>
                      );
                    })}
                  </div>
                )}
                {!isConf && pick && (
                  <div style={{ display: "grid", gridTemplateColumns: me.is_leader ? "repeat(2, minmax(0, 1fr))" : "1fr", gap: 14, paddingTop: 4 }}>
                    <a href={bookUrl(pick)} target="_blank" rel="noreferrer" className="ups press t" style={{ height: 52, borderRadius: 16, fontSize: 15, fontWeight: 500, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      네이버 예약
                    </a>
                    {me.is_leader && (
                      <Btn type="button" onClick={confirm} className="prim t" style={{ height: 52, borderRadius: 16, fontSize: 15, fontWeight: 600 }}>
                        확정
                      </Btn>
                    )}
                  </div>
                )}
                {isConf && (
                  <div style={{ display: "grid", gridTemplateColumns: me.is_leader ? "repeat(2, minmax(0, 1fr))" : "1fr", gap: 14, paddingTop: 4 }}>
                    {me.is_leader && (
                      <Btn type="button" onClick={cancel} className="ups press t" style={{ height: 52, borderRadius: 16, fontSize: 15, fontWeight: 500 }}>
                        확정 취소
                      </Btn>
                    )}
                    <Btn type="button" onClick={() => share(day)} className="prim t" style={{ height: 52, borderRadius: 16, fontSize: 15, fontWeight: 600 }}>
                      단톡방에 공유
                    </Btn>
                  </div>
                )}
              </>
            ) : (
              <>
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--meta)", padding: "18px 0 2px" }}>합주실</div>
                {STUDIOS.map((name, i) => (
                  <Row
                    key={name}
                    label={name}
                    on={std[i]}
                    onToggle={() => {
                      const nextStd = std.map((v, j) => (j === i ? !v : v));
                      if (!nextStd.some(Boolean)) return;
                      setStd(nextStd);
                      store.set("ujr.std2", nextStd);
                    }}
                  />
                ))}
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--meta)", padding: "16px 0 2px" }}>꼭 와야 하는 멤버</div>
                {data.members.map((m) => (
                  <Row
                    key={m.id}
                    label={m.name}
                    icon={m.icon}
                    on={!optional.includes(m.id)}
                    onToggle={() => {
                      const nextOpt = optional.includes(m.id) ? optional.filter((x) => x !== m.id) : [...optional, m.id];
                      setOptional(nextOpt);
                      store.set("ujr.optional", nextOpt);
                    }}
                  />
                ))}
                <Btn type="button" onClick={() => closeSheet()} className="prim t" style={{ marginTop: 14, height: 52, flexShrink: 0, borderRadius: 16, fontSize: 15, fontWeight: 600 }}>
                  완료
                </Btn>
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}

function Row({ label, icon, on, onToggle }: { label: string; icon?: string; on: boolean; onToggle: () => void }) {
  return (
    <Btn type="button" aria-pressed={on} onClick={onToggle} style={{ height: 52, flexShrink: 0, display: "flex", alignItems: "center", gap: 12, fontSize: 16, textAlign: "left" }}>
      {icon && (
        <span style={{ width: 24, height: 32, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon name={icon} size={20} sw={1.6} />
        </span>
      )}
      <span style={{ marginRight: "auto" }}>{label}</span>
      <span className={`knob t ${on ? "sel" : "ups"}`} style={{ width: 26, height: 26, borderRadius: "50%", flexShrink: 0, marginRight: 4 }} />
    </Btn>
  );
}
