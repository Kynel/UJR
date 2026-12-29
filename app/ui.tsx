"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { BANDS, RANGE_DAYS as RANGE, STUDIOS, bandOf, bookUrl, hoursText, kakaoMap, kstDay, naverMap, notice, roomsOf, type Band, type Room } from "@/lib/rooms";

type Member = { id: string; name: string; icon: string; is_leader: boolean };
type State = {
  band?: string; // whose schedule this is (a copy kept from before there were bands has none, and is UJR's)
  today: string;
  members: Member[];
  availability: { member_id: string; day: string }[];
  slots: { room: string; day: string; open: boolean }[];
  rehearsals: { day: string; room: string }[];
  polledAt: string | null;
  chat?: boolean; // the assistant can be offered (the server has a key for it)
};

const WD = ["일", "월", "화", "수", "목", "금", "토"];
const INSTRUMENTS: [string, string][] = [
  ["mic", "보컬"],
  ["guitar", "기타"],
  ["bass", "베이스"],
  ["drum", "드럼"],
  ["keys", "키보드"],
];
/* Icons: Phosphor duotone (MIT License); the guitar, bass and drum are drawn for this app on the same grid. */
const ICON: Record<string, string> = {
  mic:
    '<path d="M9.47 9.71l0 0L2.77 18.84a0.75 0.75 0 0 0 0.07 0.97l1.34 1.34a0.75 0.75 0 0 0 0.97 0.07L14.3 14.53l0 0A6 6 0 0 1 9.47 9.71Z" fill="currentColor" stroke="none" opacity=".2"/><circle cx="15.38" cy="8.63" r="6"/><path d="M19.62 12.87L11.13 4.38M8.63 15.38L9.38 14.63M9.47 9.7L2.77 18.84a0.75 0.75 0 0 0 0.07 0.97l1.34 1.34a0.75 0.75 0 0 0 0.97 0.07L14.3 14.53"/>',
  guitar:
    '<path d="M11.14 13.33C11.59 13.8 11.92 14.51 12.58 14.71C13.39 14.94 14.5 14.11 15.08 14.77C15.21 14.9 15.28 15.08 15.3 15.25C15.34 15.77 14.95 16.02 14.55 16.24C13.78 16.63 13.03 16.92 12.48 17.62C12.21 17.95 11.99 18.34 11.85 18.74C11.63 19.36 11.56 20.07 11.12 20.59C10.79 20.97 10.34 21.28 9.89 21.53C7.83 22.68 5.18 22.25 3.56 20.53C2.03 18.91 1.72 16.43 2.77 14.48C2.99 14.05 3.28 13.61 3.65 13.29C4.15 12.86 4.88 12.8 5.48 12.56C6.09 12.34 6.59 11.95 7.06 11.51C7.43 11.15 7.77 10.75 8.12 10.38C8.61 9.85 9.1 9.36 9.59 8.84C9.95 8.47 10.29 7.96 10.88 8.08C11.35 8.18 11.65 8.71 11.48 9.17C11.21 9.92 10.26 11.08 10.18 11.81C10.11 12.51 10.72 12.89 11.14 13.33Z" fill="currentColor" fill-opacity=".2"/><path d="M18.28 6.81C17.86 6.82 17.56 6.38 17.69 5.98C17.86 5.51 18.36 4.68 18.6 4.19C18.87 3.66 19.26 2.76 19.58 2.29C19.81 1.96 20.18 1.76 20.59 1.75C21.43 1.74 22.05 2.62 21.77 3.41C21.62 3.81 21.26 4.09 20.97 4.37C20.4 4.95 19.83 5.52 19.25 6.09C18.98 6.37 18.69 6.8 18.28 6.81Z" fill="currentColor" fill-opacity=".2"/><path d="M18.03 6.44L9.96 14.51M6.99 15.4L9.07 17.48M4.93 17.48L6.99 19.54"/>',
  bass:
    '<path d="M14.08 14.72C13.67 15.15 13.4 15.85 12.88 16.15C12.3 16.5 11.6 15.98 11.14 16.54C11.02 16.67 10.96 16.84 10.95 17.01C10.92 17.68 11.6 17.77 12.07 18.02C12.45 18.21 12.77 18.48 13.03 18.81C13.58 19.48 13.71 20.51 14.24 21.05C16 22.77 18.98 22.6 20.62 20.81C21.84 19.45 22.12 17.45 21.31 15.81C21.13 15.45 20.91 15.08 20.62 14.8C20.17 14.38 19.51 14.26 18.98 13.99C18.41 13.7 17.93 13.24 17.47 12.81C16.77 12.17 16.2 11.39 15.6 10.67C15.32 10.33 15.03 9.92 14.53 10.03C14.07 10.13 13.79 10.58 13.92 11.03C14.1 11.7 14.93 12.7 14.97 13.37C15.02 13.99 14.47 14.32 14.08 14.72Z" fill="currentColor" fill-opacity=".2"/><path d="M6.72 7.8C6.88 7.74 7.01 7.63 7.1 7.48C7.36 7.03 7.01 6.64 6.77 6.28C6.02 5.15 5.27 4.02 4.51 2.9C4.13 2.33 3.69 1.89 2.96 2.16C2.31 2.4 2 3.21 2.35 3.81C2.58 4.2 2.99 4.53 3.31 4.86C3.96 5.52 4.6 6.19 5.25 6.86C5.62 7.24 6.11 8.01 6.72 7.8Z" fill="currentColor" fill-opacity=".2"/><path d="M6.74 7.38L15.73 16.37M6.11 5L7.37 3.74M4.36 2.99L5.62 1.73M18.67 17.35L16.72 19.3"/>',
  drum:
    '<path d="M3.09 10.91v6.89a8.91 4.05 0 0 0 17.82 0v-6.88a8.91 4.05 0 0 1-17.82 0Z" fill="currentColor" stroke="none" opacity=".2"/><ellipse cx="12" cy="10.91" rx="8.91" ry="4.05"/><path d="M3.09 10.91v6.89a8.91 4.05 0 0 0 17.82 0v-6.88M7.55 16.38v2.43M12 17.19v2.43M16.46 16.38v2.43M4.31 2l6.07 7.29M19.7 2l-6.07 7.29"/>',
  keys:
    '<path d="M6.54 3.42v8.97a1.17 1.17 0 0 0 1.17 1.17h1.56a1.17 1.17 0 0 0 1.17-1.17V3.42M13.56 3.42v8.97a1.17 1.17 0 0 0 1.17 1.17h1.56a1.17 1.17 0 0 0 1.17-1.17V3.42" fill="currentColor" fill-opacity=".2"/><rect x="3.42" y="3.42" width="17.16" height="17.16" rx="2.15"/><path d="M8.88 20.58v-7.02M15.12 20.58v-7.02"/>',
  edit:
    '<path d="M17.63 11.63L12.38 6.38l2.78-2.78a0.75 0.75 0 0 1 1.06 0L20.41 7.78a0.75 0.75 0 0 1 0 1.06Z" fill="currentColor" stroke="none" opacity=".2"/><path d="M8.31 20.63H4.13a0.75 0.75 0 0 1-0.75-0.75V15.69a0.75 0.75 0 0 1 0.22-0.53L15.16 3.59a0.75 0.75 0 0 1 1.06 0L20.41 7.78a0.75 0.75 0 0 1 0 1.06L8.84 20.41A0.75 0.75 0 0 1 8.31 20.63ZM12.38 6.38L17.63 11.63"/>',
  users:
    '<circle cx="8.16" cy="10.26" r="4.53" fill="currentColor" stroke="none" opacity=".2"/><circle cx="8.16" cy="10.26" r="4.53"/><path d="M1.73 18.28a7.67 7.67 0 0 1 12.86 0M15.84 14.79a7.67 7.67 0 0 1 6.43 3.49M14.15 6.05A4.53 4.53 0 1 1 15.84 14.79"/>',
  plus:
    '<path d="M4.49 12L19.51 12M12 4.49L12 19.51"/>',
  back:
    '<path d="M14.83 18.38L8.46 12L14.83 5.63"/>',
  fwd:
    '<path d="M9.17 5.63L15.54 12L9.17 18.38"/>',
  share:
    '<path d="M6 9.75h12a1.5 1.5 0 0 1 1.5 1.5v7.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-7.5a1.5 1.5 0 0 1 1.5-1.5Z" fill="currentColor" stroke="none" opacity=".2"/><path d="M16.5 9.75h1.5a1.5 1.5 0 0 1 1.5 1.5v7.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-7.5a1.5 1.5 0 0 1 1.5-1.5h1.5M8.25 6l3.75-3.75l3.75 3.75M12 2.25v10.5"/>',
  refresh:
    '<path d="M15.75 9L20.25 9L20.25 4.5M20.25 9L17.6 6.35A8.25 8.25 0 0 0 6 6.28M8.25 15L3.75 15L3.75 19.5M3.75 15l2.65 2.65A8.25 8.25 0 0 0 18 17.72"/>',
  chat:
    '<path d="M12 3.75a8.25 8.25 0 0 0-7.2 12.28L3.75 20.25l4.22-1.05A8.25 8.25 0 1 0 12 3.75Z" fill="currentColor" stroke="none" opacity=".2"/><path d="M12 3.75a8.25 8.25 0 0 0-7.2 12.28L3.75 20.25l4.22-1.05A8.25 8.25 0 1 0 12 3.75Z"/>',
  send: '<path d="M12 19.5V4.5M5.25 11.25L12 4.5l6.75 6.75"/>',
  filter:
    '<circle cx="15.75" cy="16.5" r="2.25" fill="currentColor" stroke="none" opacity=".2"/><circle cx="9.75" cy="7.5" r="2.25" fill="currentColor" stroke="none" opacity=".2"/><circle cx="9.75" cy="7.5" r="2.25"/><circle cx="15.75" cy="16.5" r="2.25"/><path d="M12 7.5L20.25 7.5M3.75 7.5L7.5 7.5M18 16.5L20.25 16.5M3.75 16.5L13.5 16.5"/>',
};

function Icon({ name, size = 22, sw = 1.8 }: { name: string; size?: number; sw?: number }) {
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
      dangerouslySetInnerHTML={{ __html: ICON[name] ?? "" }}
    />
  );
}

/** The two map apps, by their own app icons. */
function MapMark({ kind }: { kind: "naver" | "kakao" }) {
  return <span aria-hidden="true" className={`appicon ${kind}`} />;
}

/** The small round buttons: map apps, the calendar's tools, the filter. */
const KNOB = { width: 38, height: 38, flexShrink: 0, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" } as const;

/** Where a rehearsal is: the room by its studio's full name, and the studio on Naver Map and Kakao Map. */
function Place({ room, small = false }: { room: Room; small?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      {/* on a narrow screen a long studio name gives way, so which room it is always shows */}
      <span style={{ flex: 1, minWidth: 0, display: "flex", fontSize: small ? 14 : 16, color: small ? "var(--sub)" : "var(--ink)" }}>
        <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{STUDIOS[room.studio].name}</span>
        {room.label && <span style={{ flexShrink: 0, whiteSpace: "pre" }}> {room.label}</span>}
      </span>
      <Out href={naverMap(room.studio)} aria-label="네이버 지도" className="ups press t" style={KNOB}>
        <MapMark kind="naver" />
      </Out>
      <Out href={kakaoMap(room.studio)} aria-label="카카오맵" className="ups press t" style={KNOB}>
        <MapMark kind="kakao" />
      </Out>
    </div>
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

/**
 * A way out to another site. A link can't carry the switch (a tap on the switch is never also a tap on
 * the link), so it is a Btn like the rest that opens the page in a new tab itself, in the same tap.
 */
function Out({ href, ...rest }: Omit<React.ComponentProps<"button">, "type" | "onClick"> & { href: string }) {
  return <Btn type="button" role="link" onClick={() => window.open(href, "_blank", "noreferrer")} {...rest} />;
}

/** Put `text` on the clipboard; false if the browser would not. */
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // older and in-app browsers: through an unseen text field
    const area = document.createElement("textarea");
    area.value = text;
    area.readOnly = true;
    Object.assign(area.style, { position: "fixed", top: "0", left: "0", opacity: "0", pointerEvents: "none" });
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    let done = false;
    try {
      done = document.execCommand("copy");
    } catch {}
    area.remove();
    return done;
  }
}

/** Open something a beat later so the press is seen first. */
const later = (fn: () => void) => () => {
  setTimeout(fn, 120);
};

/* ---------- motion ---------- */
const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const E_OUT = "cubic-bezier(0.32, 0.72, 0, 1)"; // the same curves as --e-out and --e-in in globals.css
const E_IN = "cubic-bezier(0.4, 0, 1, 1)";

let leaving = false; // a screen is on its way out
let carrying = false; // true while the next screen is being put up with a profile icon on its way to it
let land: (() => void) | null = null; // puts a travelling profile icon down at once

/**
 * Change screens. The old one fades away, then the new one is put in its place and its parts arrive (.rise).
 * `from` is the profile icon on the old screen: it does not fade with the rest but travels to its place
 * (marked data-me) on the new one. Everything here is plain DOM animation, so it runs the same in every browser.
 */
function swap(fn: () => void, from?: Element | null) {
  if (leaving) return fn(); // something else changes the screen meanwhile: no second animation on top
  land?.();
  const old = document.querySelector<HTMLElement>(".screen");
  if (!old || reduced()) return fn();
  leaving = true;
  old.style.pointerEvents = "none";
  // a copy of the icon stays where it is while its screen fades
  const icon = from instanceof HTMLElement ? from : null;
  let ghost: HTMLElement | null = null;
  if (icon) {
    const r = icon.getBoundingClientRect();
    ghost = icon.cloneNode(true) as HTMLElement;
    ghost.removeAttribute("data-me");
    ghost.className = "";
    Object.assign(ghost.style, {
      position: "fixed",
      left: `${r.left}px`,
      top: `${r.top}px`,
      width: `${r.width}px`,
      height: `${r.height}px`,
      margin: "0",
      zIndex: "30",
      pointerEvents: "none",
      transformOrigin: "0 0",
      color: getComputedStyle(icon).color,
    });
    document.body.appendChild(ghost);
    icon.style.visibility = "hidden";
  }
  // the fade waits a moment, so the press that started it is seen
  const out = old.animate(
    [
      { opacity: 1, transform: "none" },
      { opacity: 0, transform: "translateY(-8px)" },
    ],
    { duration: 140, delay: 90, easing: E_IN, fill: "forwards" },
  );
  const next = () => {
    leaving = false;
    carrying = !!ghost;
    try {
      flushSync(fn);
    } finally {
      carrying = false;
    }
    if (old.isConnected) {
      // nothing replaced the screen after all
      out.cancel();
      old.style.pointerEvents = "";
      if (icon) icon.style.visibility = "";
      ghost?.remove();
      return;
    }
    const now = document.querySelector<HTMLElement>(".screen");
    if (now) {
      // the second tap of a double tap was meant for the screen that left
      now.style.pointerEvents = "none";
      setTimeout(() => (now.style.pointerEvents = ""), 250);
    }
    if (!ghost) return;
    const g = ghost;
    const to = now?.querySelector<HTMLElement>("[data-me]");
    if (!to) {
      g.animate({ opacity: [1, 0] }, { duration: 140, easing: E_IN, fill: "forwards" }).finished.then(() => g.remove(), () => g.remove());
      return;
    }
    // the copy travels to where the icon sits on the new screen, and is exchanged for the real one there
    const a = g.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    const opt = { duration: 440, easing: E_OUT, fill: "forwards" } as const;
    const [sa, sb] = [g.querySelector("svg"), to.querySelector("svg")];
    if (sa && sb) sa.animate({ strokeWidth: [sa.getAttribute("stroke-width") ?? "", sb.getAttribute("stroke-width") ?? ""] }, opt);
    const fly = g.animate({ transform: ["none", `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${b.width / a.width})`] }, opt);
    to.style.visibility = "hidden";
    const done = () => {
      if (land !== done) return;
      land = null;
      to.style.visibility = "";
      g.remove();
    };
    land = done;
    fly.finished.then(done, done);
  };
  out.finished.then(next, next);
}

/* ---------- taps ----------
   The pressed look is a class instead of :active. That lets it wait a moment on touch, so a finger that
   is starting a scroll or a swipe never shows it, and lets it last long enough to be seen on the quickest tap. */
function watchTaps() {
  const owner = new WeakMap<Element, object>(); // the press an element is showing; a later one takes over
  const letGo = (el: Element, me: object, wait: number) =>
    setTimeout(() => {
      if (owner.get(el) !== me) return;
      owner.delete(el);
      el.classList.remove("pressed");
    }, wait);
  const down = (e: PointerEvent) => {
    if (!e.isPrimary || e.button > 0) return;
    const el = (e.target as Element | null)?.closest?.("button,a");
    if (!el || el.matches(":disabled")) return;
    const me = {};
    owner.set(el, me);
    let at = 0; // when the look went on
    const show = () => {
      if (at || owner.get(el) !== me) return;
      at = performance.now();
      el.classList.add("pressed");
    };
    const timer = e.pointerType === "touch" ? setTimeout(show, 70) : (show(), undefined);
    const types = ["pointermove", "pointerup", "pointercancel"] as const;
    const on = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      if (ev.type === "pointermove" && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) <= 10) return;
      clearTimeout(timer);
      for (const type of types) document.removeEventListener(type, on, true);
      if (ev.type !== "pointerup") return void letGo(el, me, 0); // it became a scroll or a swipe
      show(); // a tap shorter than the wait is answered all the same
      letGo(el, me, Math.max(0, 200 - (performance.now() - at)));
    };
    for (const type of types) document.addEventListener(type, on, true);
  };
  const click = (e: MouseEvent) => {
    const target = e.target as Element | null;
    const el = target?.closest?.("button,a");
    if (!el || target?.matches(".hx input")) return; // the switch repeats the click it was given
    haptic();
    if (owner.has(el)) return;
    // pressed from the keyboard, or by a finger that wandered: answered all the same
    const me = {};
    owner.set(el, me);
    el.classList.add("pressed");
    letGo(el, me, 200);
  };
  document.addEventListener("pointerdown", down, true);
  document.addEventListener("click", click, true);
  return () => {
    document.removeEventListener("pointerdown", down, true);
    document.removeEventListener("click", click, true);
  };
}

/** The finger a gesture is following, if it is still down. */
const touchOf = (e: React.TouchEvent, id: number) => Array.from(e.touches).find((t) => t.identifier === id);

/**
 * How fast a drag was going when it was let go at `now`, in px/ms, from its last [time, position] samples.
 * Only the last tenth of a second counts, and a finger that rested before lifting has no speed left.
 */
const speed = (pts: [number, number][], now: number) => {
  const [t1, x1] = pts[pts.length - 1] ?? [0, 0];
  const [t0, x0] = pts.find(([t]) => t1 - t <= 100) ?? [t1, x1];
  return t1 > t0 && now - t1 < 80 ? (x1 - x0) / (t1 - t0) : 0;
};

/** Resistance past an edge: follows the finger less and less, never further than `max`. */
const rubber = (x: number, max = 56) => (x * 0.55 * max) / (max + x * 0.55);

const STIFF = 22; // rad/s; the sheet's spring is critically damped, so it never bounces
const GLIDE = "glide"; // the sheet's top following a change in its height (Schedule)
/** How far a glide has the sheet moved right now, in px down (0 where the browser has no separate translate property). */
const glideY = (el: HTMLElement) => parseFloat((getComputedStyle(el).translate || "").split(" ")[1]) || 0;
/** Stop the moves on these elements, all but a glide: that one runs on to its end alongside whatever comes next. */
const halt = (...els: (HTMLElement | null)[]) =>
  els.forEach((el) =>
    el?.getAnimations().forEach((a) => {
      if (a.id !== GLIDE) a.cancel();
    }),
  );
/**
 * Move the sheet from `from` px to `to` px below its resting place, starting at `v` px/s, as one compositor
 * animation. The scrim's opacity is tied to the same positions, so it always shows how open the sheet is.
 */
function springSheet(sheet: HTMLElement, scrim: HTMLElement | null, from: number, to: number, v = 0) {
  const h = sheet.offsetHeight;
  const leaving = to > h; // on the way out it only has to get out of sight, not settle
  // a glide still lifting the sheet runs on alongside (halt): on the way out, go that much further, so it ends out of sight
  const lift = leaving ? Math.max(0, -glideY(sheet)) : 0;
  if (leaving) to += lift;
  const shade = (y: number) => ({ opacity: 1 - Math.min(1, Math.max(0, y / h)) });
  if (reduced()) {
    // no travel and no bounce: it fades in or out where it stands, or eases back after a drag, in a moment
    halt(sheet, scrim);
    const o = { duration: 180, easing: "ease", fill: leaving ? ("forwards" as const) : ("none" as const) };
    if (leaving || from >= h) {
      const y = leaving ? from : 0;
      scrim?.animate([leaving ? shade(from) : { opacity: 0 }, { opacity: leaving ? 0 : 1 }], o);
      return sheet.animate([{ transform: `translateY(${y}px)`, opacity: leaving ? 1 : 0 }, { transform: `translateY(${y}px)`, opacity: leaving ? 0 : 1 }], o);
    }
    scrim?.animate([shade(from), shade(to)], o);
    return sheet.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], o);
  }
  const x0 = from - to;
  const ys: number[] = [];
  for (let i = 0; i <= 90; i++) {
    const t = i / 60;
    const x = (x0 + (v + STIFF * x0) * t) * Math.exp(-STIFF * t);
    ys.push(to + x);
    if (leaving ? to + x >= h + lift : i > 2 && Math.abs(x) < 0.5 && Math.abs(v * t) * Math.exp(-STIFF * t) < 0.5) break;
  }
  if (!leaving) ys.push(to);
  const o = { duration: (ys.length - 1) * (1000 / 60), fill: leaving ? ("forwards" as const) : ("none" as const) };
  halt(sheet, scrim);
  scrim?.animate(ys.map(shade), o);
  return sheet.animate(ys.map((y) => ({ transform: `translateY(${y}px)` })), o);
}
const sheetY = (el: HTMLElement) => new DOMMatrix(getComputedStyle(el).transform).m42;

const GAP = 24; // px between two month pages
/** Where the calendar track sits when month `i` of `n` is showing, plus `x` px of finger travel. */
const pageX = (i: number, n: number, x = 0) => `translateX(calc(${-i} * (100% + ${GAP}px) / ${n} + ${x}px))`;

/** The refresh icon: turns at a steady pace while busy, then finishes its turn and slows to a stop. */
function Spinner({ on, children }: { on: boolean; children: React.ReactNode }) {
  const [phase, setPhase] = useState<"" | "run" | "stop">("");
  if (on && phase === "") setPhase("run");
  return (
    // asked again while it slows down: it finishes that turn first, so it never jumps back
    <span className={`spinner ${phase}`} onAnimationIteration={() => !on && setPhase("stop")} onAnimationEnd={() => setPhase(on ? "run" : "")}>
      {children}
    </span>
  );
}

/** A signal that gives up on a request after `ms` (where the browser has one). */
const deadline = (ms: number) => (typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(ms) : undefined);

/**
 * Ask the server. A refusal it explains (a 4xx with a reason, in Korean) is thrown with that reason; a lost connection
 * or a server failure is thrown without one, and the caller says what did not happen in its own words.
 */
async function api(path: string, method = "GET", body?: unknown, wait = 10_000) {
  const res = await fetch(path, {
    method,
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    // a request that stalls (a phone between networks) fails in time instead of holding back every save after it
    signal: deadline(wait),
  }).catch(() => null);
  const json = res ? await res.json().catch(() => ({})) : {};
  if (!res?.ok) throw new Error(res && res.status < 500 && typeof json.error === "string" ? json.error : "");
  return json;
}
/** What to tell the person when `e` stopped something: the server's reason if it gave one, else `fallback`. */
const why = (e: unknown, fallback: string) => (e instanceof Error && e.message) || fallback;

const store = {
  get<T>(key: string, fallback: T): T {
    try {
      const v = localStorage.getItem(key);
      return v ? (JSON.parse(v) as T) : fallback; // (a stored null is read as null, not as the fallback)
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

/* ---------- shared state ----------
   Kept outside React so the copy saved on the last visit can be shown on the very first paint,
   before the server has answered. It holds one band's schedule at a time: the band being looked at. */
const SAVED = "ujr.state.1";
// UJR was the only band at first, so what a device keeps for it is still under the first names
const savedKey = (band: string) => (band === "ujr" ? SAVED : `${SAVED}.${band}`);
const meKey = (band: string) => (band === "ujr" ? "ujr.me" : `ujr.me.${band}`);
const readState = (text: string | null): State | null => {
  try {
    const v = text ? (JSON.parse(text) as State) : null;
    return v && typeof v.today === "string" && [v.members, v.availability, v.slots, v.rehearsals].every(Array.isArray) ? v : null;
  } catch {
    return null;
  }
};
const live = {
  band: null as string | null, // the band being looked at; none on the list of bands
  state: null as State | null,
  text: "", // the server answer `state` came from; "" once something was changed on this device
  subs: new Set<() => void>(),
  put(next: State | null, text = "") {
    live.state = next;
    live.text = text;
    live.subs.forEach((f) => f());
  },
  /** Look at another band (or none): its copy from the last visit shows until the server answers. */
  open(band: string | null) {
    live.band = band;
    epoch++; // an answer on its way is about the band before
    let text: string | null = null;
    try {
      text = band && localStorage.getItem(savedKey(band));
    } catch {}
    const saved = readState(text);
    // the copy may be from an earlier day: the date is then the device's (Korea time), the rest waits for the server
    const now = kstDay();
    if (saved && saved.today >= now) live.put(saved, text ?? "");
    else live.put(saved && { ...saved, today: now });
  },
};
/** Keep what is on screen for the next visit. */
const keep = (text = JSON.stringify(live.state)) => {
  try {
    if (live.band && live.state) localStorage.setItem(savedKey(live.band), text);
  } catch {}
};
const subscribe = (f: () => void) => {
  live.subs.add(f);
  return () => {
    live.subs.delete(f);
  };
};
const setData: React.Dispatch<React.SetStateAction<State | null>> = (next) => live.put(typeof next === "function" ? next(live.state) : next);

let epoch = 0; // moves whenever a save starts or ends: a read that overlapped one may be out of date
let pending = 0; // saves on their way
let failed = false; // a save did not arrive, so the screen may show more than the server has (until the next read)
let writing: Promise<unknown> = Promise.resolve();
let queued: Promise<unknown> = Promise.resolve(); // the last change sent through queue()
let keeping: ReturnType<typeof setTimeout> | undefined;

/**
 * The band a visit starts in: the one in the address (/niwaka), else where this device was last: in a band, or on the
 * list of bands (none). A device that has a profile from before there were bands was in UJR.
 */
function firstBand(): string | null {
  if (typeof window === "undefined") return null;
  const at = bandOf(location.pathname.slice(1));
  const last = store.get<string | null | undefined>("ujr.band", undefined);
  return (at ?? (last === undefined && store.get<string | null>("ujr.me", null) ? BANDS[0] : bandOf(last)))?.id ?? null;
}
live.open(firstBand());
/** Save something. Reads wait for it, so a refresh can never put back what was just changed. */
function save<T>(send: () => Promise<T>) {
  epoch++;
  pending++;
  clearTimeout(keeping);
  const sent = send();
  const done = (ok: boolean) => {
    epoch++;
    pending--;
    if (!ok) failed = true;
    // everything has arrived: what the screen shows is what the next visit should start from
    if (!pending && !failed) keeping = setTimeout(keep, 500);
  };
  writing = Promise.all([
    writing,
    sent.then(
      () => done(true),
      () => done(false),
    ),
  ]);
  return sent;
}

/** Send a change once the ones before it are back, so two quick changes can't arrive the wrong way round (also across screens). */
function queue<T>(send: () => Promise<T>) {
  const sent = save(() => queued.then(send));
  queued = sent.catch(() => {});
  return sent;
}

/** The current state as the server sent it. The page starts this request before any script has loaded. */
async function fetchState(band: string) {
  const w = window as { __state?: { band: string; text: Promise<string | null> } };
  const early = w.__state?.band === band ? w.__state.text : null;
  w.__state = undefined;
  // neither the early request nor a new one is waited on for ever: a stalled read fails, and is tried again
  const late = early && (await Promise.race([early, new Promise<null>((done) => setTimeout(() => done(null), 10_000))]));
  const text = late || (await (await fetch(`/api/state?band=${band}`, { cache: "no-store", signal: deadline(10_000) })).text());
  const next = readState(text);
  if (!next || (next.band ?? "ujr") !== band) throw new Error("불러오지 못했어요");
  return { next, text };
}

/** False until the app's font can be drawn: text is first shown in its own face and never changes under the reader. */
function useFont() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const done = () => setReady(true);
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-asta").trim();
    const late = setTimeout(done, 1500); // on a very slow line the system font shows meanwhile
    Promise.resolve(family && document.fonts ? document.fonts.load(`16px ${family}`, "가A1") : null).then(done, done);
    return () => clearTimeout(late);
  }, []);
  return ready;
}

export default function App() {
  const data = useSyncExternalStore(
    subscribe,
    () => live.state,
    () => null,
  );
  const font = useFont();
  const [bandId, setBandId] = useState(() => live.band);
  const band = bandOf(bandId);
  const mine = (b: string | null) => (b ? store.get<string | null>(meKey(b), null) : null); // the profile this device last used in a band
  const [meId, setMeId] = useState<string | null>(() => mine(live.band));
  const [screen, setScreen] = useState<"band" | "pick" | "new" | "edit" | "main" | "chat">(() => (!live.band ? "band" : mine(live.band) ? "main" : "pick"));
  const [editId, setEditId] = useState<string | null>(null);
  const [toast, setToast] = useState({ msg: "", out: false });
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const say = useCallback((msg: string) => {
    setToast({ msg, out: false });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => {
      setToast({ msg, out: true }); // leaves with a short fade
      toastTimer.current = setTimeout(() => setToast({ msg: "", out: false }), 180);
    }, 2400);
  }, []);

  const reads = useRef(() => {}); // starts the first read of a band that was just opened
  const [stuck, setStuck] = useState(false); // the band on screen could not be read and there is nothing of it to show: the way back is offered
  /** Read the schedule; false if it could not be read. */
  const load = useCallback(async () => {
    try {
      for (let i = 0; i < 4; i++) {
        while (pending) await writing; // every save on its way, also the ones started during the wait
        const at = epoch;
        if (!live.band) return false; // on the list of bands there is nothing to read
        const { next, text } = await fetchState(live.band);
        if (at !== epoch) continue; // a save crossed this read, or another band was opened: ask again
        failed = false;
        if (text !== live.text) {
          live.put(next, text);
          keep(text);
        }
        return true;
      }
    } catch {
      // with something already on screen, a refresh that fails is not worth interrupting for
    }
    return false;
  }, []);

  useEffect(() => {
    let gone = false;
    let wait: ReturnType<typeof setTimeout> | undefined;
    // the first read; while there is nothing to show, it says so once and tries again soon, not only at the minute's refresh
    async function read(tries: number) {
      const b = live.band;
      if (gone || !b || (await load()) || live.state || live.band !== b) return;
      if (tries === 0) say("불러오지 못했어요");
      setStuck(true);
      wait = setTimeout(() => live.state || live.band !== b || read(tries + 1), Math.min(2000 * 2 ** tries, 15_000));
    }
    const first = setTimeout(() => read(0), 0);
    reads.current = () => {
      clearTimeout(wait);
      read(0);
    };
    const onFocus = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onFocus);
    window.addEventListener("online", load);
    const timer = setInterval(load, 60_000);
    const unwatch = watchTaps();
    return () => {
      gone = true;
      clearTimeout(wait);
      window.removeEventListener("online", load);
      document.removeEventListener("visibilitychange", onFocus);
      unwatch();
      clearInterval(timer);
      clearTimeout(first);
    };
  }, [load, say]);

  useEffect(() => {
    // arriving by a band's address on a device with a profile in it: that band is where the device is from now on
    if (live.band && store.get<string | null>(meKey(live.band), null)) store.set("ujr.band", live.band);
  }, []);

  const me = data?.members.find((m) => m.id === meId) ?? null;
  const [tour, setTour] = useState(false);
  const endTour = useCallback((seen: boolean) => {
    if (seen) store.set(TOURED, "done");
    setTour(false);
  }, []);
  const home = font && !!band && screen === "main" && !!me; // the schedule is on screen
  useEffect(() => {
    if (!home || store.get<string | null>(TOURED, null) === "done") return;
    // Once the screen has arrived, and never under a finger: not over an open sheet, and not while something is
    // being pressed or was a moment ago (a tap opens its sheet or its screen a little later).
    const since = Date.now();
    let touched = 0;
    let down = false;
    const press = (e: Event) => {
      down = e.type === "pointerdown";
      touched = Date.now();
    };
    for (const ev of ["pointerdown", "pointerup", "pointercancel"]) document.addEventListener(ev, press, true);
    const t = setInterval(() => {
      const now = Date.now();
      if (now - since < 900 || down || now - touched < 700 || document.querySelector(".scrim")) return;
      clearInterval(t);
      setTour(true);
    }, 150);
    return () => {
      clearInterval(t);
      for (const ev of ["pointerdown", "pointerup", "pointercancel"]) document.removeEventListener(ev, press, true);
      setTour(false); // (the schedule left the screen: the tour goes with it, to come back with it)
    };
  }, [home]);
  // without a band there is only the list of bands; a saved profile that no longer exists sends the person back to the picker
  const view = !band ? "band" : (screen === "main" || screen === "chat") && data && !me ? "pick" : screen;

  const enter = (id: string) => {
    if (bandId) store.set(meKey(bandId), id);
    store.set("ujr.band", bandId); // the band a profile was chosen in is where this device is from now on
    setMeId(id);
    setScreen("main");
  };
  const go = (s: typeof screen, icon?: Element | null) => swap(() => setScreen(s), icon);
  /** The leader, on their own device, hands the band over to another member. True once it is done. */
  const handOver = async (to: string) => {
    try {
      await save(() => api("/api/leader", "POST", { memberId: meId, to }));
      setBandData((d) => (d ? { ...d, members: d.members.map((x) => ({ ...x, is_leader: x.id === to })) } : d));
      say("밴드장을 넘겼어요");
      return true;
    } catch (e) {
      say(why(e, "넘기지 못했어요"));
      load(); // the answer may have been lost on the way back: show who leads now
      return false;
    }
  };
  /** Open a band, straight to its schedule when this device has a profile in it; or go back to the list of bands. */
  const openBand = (id: string | null) => {
    store.set("ujr.band", id);
    live.open(id);
    setStuck(false);
    setBandId(id);
    setMeId(mine(id));
    setScreen(!id ? "band" : mine(id) ? "main" : "pick");
    // the address says which band this is, so it can be passed on or kept as it is
    try {
      history.replaceState(null, "", id ? `/${id}` : "/");
    } catch {}
    if (id) reads.current();
  };
  // The page's name, and what a phone takes when the page is added to its home screen (name, icon, where it opens),
  // follow the band on screen: the address changes without the page being fetched again, so its head has to be told.
  useEffect(() => {
    document.title = band?.name ?? "합주 일정";
    const b = band ?? BANDS[0];
    document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute("content", b.name);
    document.querySelector('link[rel="apple-touch-icon"]')?.setAttribute("href", `/${b.id}-apple.png`);
    document.querySelector('link[rel="manifest"]')?.setAttribute("href", band ? `/${band.id}/app.webmanifest` : "/manifest.webmanifest");
  }, [band]);
  // a change that comes back after its band was left is not shown on the band opened since
  const setBandData = useCallback<typeof setData>(
    (next) => {
      if (live.band === bandId) setData(next);
    },
    [bandId],
  );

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
        {!font ? null : view === "band" || !band ? (
          <Screen key="band"><Bands onPick={(id) => swap(() => openBand(id))} /></Screen>
        ) : !data ? (
          // Nothing of the band to show yet. Someone choosing a profile sees the band's name and the way back at once, and
          // the profiles join them; a device with a profile here waits for its schedule, and gets the way back if that fails.
          screen === "pick" ? (
            <Screen key="pick"><Picker band={band} members={null} meId={null} onBack={() => swap(() => openBand(null))} onPick={() => {}} onHand={async () => false} onNew={() => {}} onEdit={() => {}} /></Screen>
          ) : (
            stuck && <Screen key="wait"><Waiting band={band} onBack={() => swap(() => openBand(null))} /></Screen>
          )
        ) : view === "pick" ? (
          <Screen key="pick"><Picker
            band={band}
            members={data.members}
            meId={meId}
            onBack={() => swap(() => openBand(null))}
            onPick={(id, icon) => swap(() => enter(id), icon)}
            onHand={handOver}
            onNew={() => go("new")}
            onEdit={(id) => swap(() => {
              setEditId(id);
              setScreen("edit");
            })}
          /></Screen>
        ) : view === "edit" && data.members.some((m) => m.id === editId) ? (
          <Screen key="edit"><NewProfile
            band={band}
            member={data.members.find((m) => m.id === editId)}
            onBack={() => go("pick")}
            onDone={(m) => swap(() => {
              setBandData((d) => (d ? { ...d, members: d.members.map((x) => (x.id === m.id ? m : x)) } : d));
              setScreen("pick");
            })}
            say={say}
          /></Screen>
        ) : view === "new" ? (
          <Screen key="new"><NewProfile
            band={band}
            onBack={() => go("pick")}
            onDone={(m) => swap(() => {
              setBandData((d) => (d ? { ...d, members: [...d.members.filter((x) => x.id !== m.id), m] } : d));
              enter(m.id);
            })}
            say={say}
          /></Screen>
        ) : view === "chat" && me && data.chat ? (
          <Screen key="chat"><Chat band={band} me={me} reload={load} say={say} onBack={() => go("main")} /></Screen>
        ) : me ? (
          <Screen key="main" inert={tour}><Schedule band={band} data={data} setData={setBandData} me={me} reload={load} say={say} onProfile={(icon) => go("pick", icon)} onChat={data.chat ? () => go("chat") : undefined} /></Screen>
        ) : null}
        {tour && home && (
          <Tour leader={me.is_leader} onDone={endTour} />
        )}
        {toast.msg && (
          <div
            role="status"
            className={`up toast ${toast.out ? "out" : ""}`}
            style={{
              position: "absolute",
              left: 24,
              right: 24,
              padding: "14px 18px",
              pointerEvents: "none",
              borderRadius: 16,
              fontSize: 14,
              textAlign: "center",
              zIndex: 20,
            }}
          >
            {toast.msg}
          </div>
        )}
      </div>
    </div>
  );
}

function Screen({ children, inert }: { children: React.ReactNode; inert?: boolean }) {
  return (
    <div className="screen" inert={inert} style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", position: "relative" }}>
      {children}
    </div>
  );
}

/* ---------- 0. the bands ---------- */
function Bands({ onPick }: { onPick: (id: string) => void }) {
  return (
    <div className="scroll" style={{ flex: 1, overflowY: "auto", padding: "96px 28px 32px", display: "flex", flexDirection: "column", gap: 44 }}>
      <div className="rise" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ fontSize: 30, fontWeight: 600, letterSpacing: -0.1 }}>합주 일정</div>
        <div style={{ fontSize: 16, color: "var(--sub)" }}>어느 밴드인가요?</div>
      </div>
      <div className="rise" style={{ "--i": 1, display: "flex", flexDirection: "column", gap: 18 } as React.CSSProperties}>
        {BANDS.map((b) => (
          <Btn key={b.id} type="button" onClick={() => onPick(b.id)} className="ups press t" style={{ height: 68, flexShrink: 0, padding: "0 16px 0 24px", borderRadius: 20, display: "flex", alignItems: "center", gap: 10, textAlign: "left" }}>
            <span style={{ flex: 1, minWidth: 0, fontSize: 18, fontWeight: 600, letterSpacing: -0.1 }}>{b.name}</span>
            <span style={{ color: "var(--faint)", display: "flex" }}>
              <Icon name="fwd" size={18} sw={2} />
            </span>
          </Btn>
        ))}
      </div>
    </div>
  );
}

/* ---------- a band that could not be read yet: its name, and the way back to the bands (it is tried again meanwhile) ---------- */
function Waiting({ band, onBack }: { band: Band; onBack: () => void }) {
  return (
    <div style={{ flex: 1, padding: "16px 28px 32px", display: "flex", flexDirection: "column", gap: 44 }}>
      <Btn type="button" aria-label="밴드 바꾸기" onClick={onBack} className="ups press t rise" style={{ width: 40, height: 40, flexShrink: 0, margin: "0 0 -4px -4px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon name="back" size={18} sw={2} />
      </Btn>
      <div className="rise" style={{ fontSize: 30, fontWeight: 600, letterSpacing: -0.1 }}>{band.name}</div>
    </div>
  );
}

/* ---------- 1. profile picker ---------- */
function Picker({ band, members, meId, onBack, onPick, onHand, onNew, onEdit }: { band: Band; members: Member[] | null; meId: string | null; onBack: () => void; onPick: (id: string, icon: Element | null) => void; onHand: (to: string) => Promise<boolean>; onNew: () => void; onEdit: (id: string) => void }) {
  const [editing, setEditing] = useState(false);
  // The band's leader, on their own device, can hand the band over from here: they say so, choose who, and confirm.
  const canHand = !!members && members.length > 1 && !!members.find((m) => m.id === meId)?.is_leader;
  const [handing, setHanding] = useState(false);
  const [to, setTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hand = canHand && handing;
  const heir = hand && members.some((m) => m.id === to && m.id !== meId) ? to : null;
  const stopHanding = () => {
    setHanding(false);
    setTo(null);
  };
  const BAR: React.CSSProperties = { height: 52, borderRadius: 16, fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center" };
  const [carried] = useState(() => carrying); // a profile icon is on its way here from the schedule
  return (
    <div className="scroll" style={{ flex: 1, overflowY: "auto", padding: "16px 28px 32px", display: "flex", flexDirection: "column", gap: 44 }}>
      {/* back to the bands; the title below stays where it always was */}
      <Btn type="button" aria-label="밴드 바꾸기" onClick={onBack} className="ups press t rise" style={{ width: 40, height: 40, flexShrink: 0, margin: "0 0 -4px -4px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon name="back" size={18} sw={2} />
      </Btn>
      <div className="rise" style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ fontSize: 30, fontWeight: 600, letterSpacing: -0.1 }}>{band.name}</div>
          <div style={{ fontSize: 16, color: "var(--sub)" }}>{hand ? "누구에게 넘길까요?" : editing ? "누구를 수정할까요?" : "누가 들어오나요?"}</div>
        </div>
        {members && members.length > 0 && (
          <Btn type="button" aria-label="프로필 수정" aria-pressed={editing} inert={hand} onClick={() => setEditing(!editing)} className={`t ${editing ? "sel" : "ups press"}`} style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: editing ? "var(--ink)" : "var(--sub)", opacity: hand ? 0.35 : 1 }}>
            <Icon name="edit" size={17} />
          </Btn>
        )}
      </div>
      {/* with an icon travelling in from the schedule, the grid only fades: the icon has to land exactly where it will sit */}
      {/* (while the band is still being read there are no profiles to show, nor a way to add one: they arrive together) */}
      {members && <div className="rise" style={{ "--i": 1, "--rise": carried ? "0px" : undefined, display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "28px 12px" } as React.CSSProperties}>
        {members.map((m) => (
          <Btn
            key={m.id}
            type="button"
            aria-pressed={hand ? heir === m.id : undefined}
            inert={hand && m.id === meId}
            onClick={(e) => (hand ? setTo(m.id) : editing ? onEdit(m.id) : onPick(m.id, e.currentTarget.querySelector("[data-icon]")))}
            className="t"
            style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, opacity: hand && m.id === meId ? 0.35 : 1 }}
          >
            <span className={`knob t ${heir === m.id ? "sel" : "up"}`} style={{ width: 84, height: 84, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span data-icon="" data-me={m.id === meId ? "" : undefined} style={{ display: "flex" }}>
                <Icon name={m.icon} size={38} sw={1.4} />
              </span>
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
        <Btn type="button" inert={hand} onClick={onNew} className="t" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, opacity: hand ? 0.35 : 1 }}>
          <span className="knob up t" style={{ width: 84, height: 84, borderRadius: "50%", color: "var(--meta)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="plus" size={26} />
          </span>
          <span style={{ fontSize: 15, color: "var(--sub)" }}>추가</span>
        </Btn>
      </div>}
      {canHand && (
        <div className="rise" style={{ "--i": 2 } as React.CSSProperties}>
          {hand ? (
            <div key="go" className="fade" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14 }}>
              <Btn type="button" onClick={() => !busy && stopHanding()} className="ups press t" style={{ ...BAR, fontWeight: 500 }}>
                취소
              </Btn>
              <Btn
                type="button"
                disabled={!heir || busy}
                onClick={async () => {
                  if (!heir || busy) return;
                  setBusy(true);
                  if (await onHand(heir)) stopHanding();
                  setBusy(false);
                }}
                className="prim t"
                style={{ ...BAR, fontWeight: 600 }}
              >
                넘기기
              </Btn>
            </div>
          ) : (
            <Btn
              key="ask"
              type="button"
              onClick={() => {
                setEditing(false);
                setHanding(true);
              }}
              className="ups press t fade"
              style={{ ...BAR, width: "100%", fontWeight: 500 }}
            >
              밴드장 위임
            </Btn>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- 1-1. new profile ---------- */
function NewProfile({ band, member, onBack, onDone, say }: { band: Band; member?: Member; onBack: () => void; onDone: (m: Member) => void; say: (m: string) => void }) {
  const [icon, setIcon] = useState(member?.icon ?? "guitar");
  const [name, setName] = useState(member?.name ?? "");
  const [busy, setBusy] = useState(false);
  // a new profile's id is made here, once: tapped again after an answer that never came, the server finishes that one profile
  const [id] = useState(() => member?.id ?? globalThis.crypto?.randomUUID?.());
  const submit = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      const m: Member = await save(() => api("/api/members", member ? "PATCH" : "POST", { id, name, icon, band: band.id }));
      onDone(m);
    } catch (e) {
      say(why(e, "저장하지 못했어요"));
      setBusy(false);
    }
  };
  return (
    <div style={{ flex: 1, padding: "16px 24px 40px", display: "flex", flexDirection: "column" }}>
      <Btn type="button" aria-label="뒤로" onClick={() => !busy && onBack()} className="ups press t rise" style={{ width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon name="back" size={18} sw={2} />
      </Btn>
      <div className="rise" style={{ "--i": 1, flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", paddingBottom: 60 } as React.CSSProperties}>
        <div style={{ fontSize: 28, fontWeight: 600, letterSpacing: -0.1 }}>{member ? "프로필 수정" : "새 프로필"}</div>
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
          enterKeyHint="done"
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

/* ---------- the first visit: shown around ---------- */
const TOURED = "ujr.tour"; // "done" once this device has been shown around, or has skipped it
/** The stops, each a part of the schedule screen (marked data-tour) and a line about it (most: no more of its height than this is lit). A part that is not there is passed over. */
const STOPS: { at: string; say: (leader: boolean) => string; most?: number }[] = [
  { at: "cal", say: () => "달력에서 내가 되는 날을 눌러요. 다시 누르면 지워져요." },
  // (a long list is lit down to its second row)
  { at: "list", most: 222, say: (leader) => (leader ? "모두가 되는 날 중 빈 방이 있는 날이 여기 모여요. 눌러서 방을 고르고 합주를 확정해요." : "모두가 되는 날 중 빈 방이 있는 날이 여기 모여요. 누르면 빈 방을 볼 수 있어요.") },
  { at: "chat", say: () => "일정이 궁금하면 챗봇에게 물어봐요. 되는 날을 대신 표시해 주기도 해요." },
  { at: "me", say: () => "프로필이나 밴드는 여기서 바꿔요." },
];

/**
 * The tour: the screen dims but for one part at a time, with a line about it beside it. The lit part is a window
 * whose shadow is the dimming, so it moves from part to part in one piece; nothing under it can be touched meanwhile.
 * It ends with onDone(true) when the person has been through it or skipped it, and with onDone(false) when it had
 * nothing to show (no part found on the screen): it must never hold the screen under it.
 */
function Tour({ leader, onDone }: { leader: boolean; onDone: (seen: boolean) => void }) {
  const [stops] = useState(() => STOPS.filter((s) => document.querySelector(`[data-tour="${s.at}"]`))); // the parts that are on this screen
  const [i, setI] = useState(0);
  const [part, setPart] = useState<{ x: number; y: number; w: number; h: number } | null>(null); // the part, within the screen
  const [size, setSize] = useState<{ W: number; H: number } | null>(null); // the screen
  const [tall, setTall] = useState(0); // the panel's height
  const [out, setOut] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const still = reduced(); // nothing travels: the window and the line are swapped, with the short fade
  const stop = stops[i];
  const at = stop?.at;
  const most = stop?.most ?? Infinity;

  const none = !stops.length;
  useEffect(() => {
    if (none) onDone(false);
  }, [none, onDone]);
  useEffect(() => {
    const el = at ? document.querySelector<HTMLElement>(`[data-tour="${at}"]`) : null;
    if (!el) return;
    const show = () => el.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
    show();
    // the part is followed while it is lit: it moves as the page scrolls to it, and when the window is resized or turned
    let frame = 0;
    let last = "";
    let was = "";
    const follow = () => {
      const host = root.current?.getBoundingClientRect();
      if (host) {
        const r = el.getBoundingClientRect();
        const PAD = 8;
        const EDGE = 6;
        const x = Math.max(EDGE, r.left - host.left - PAD);
        const y = Math.max(EDGE, r.top - host.top - PAD);
        const w = Math.min(host.width - EDGE, r.right - host.left + PAD) - x;
        const h = Math.min(host.height - EDGE, Math.min(r.bottom, r.top + most) - host.top + PAD) - y;
        const screen = `${Math.round(host.width)},${Math.round(host.height)}`;
        if (screen !== was) {
          if (was) show(); // (a screen that changed its size may have left the part out of view)
          was = screen;
          setSize({ W: host.width, H: host.height });
        }
        const now = [x, y, w, h].map(Math.round).join();
        if (now !== last) {
          last = now;
          setPart(w > 0 && h > 0 ? { x, y, w, h } : null);
        }
      }
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [at, most, still]);
  const H = size?.H ?? 0;
  useLayoutEffect(() => {
    setTall(panel.current?.offsetHeight ?? 0);
  }, [i, H, size?.W]);
  const shown = !!stop && !!size;
  useEffect(() => {
    if (shown) next.current?.focus({ preventScroll: true });
  }, [i, shown]);

  /** Leave: the dimming fades, the page goes back to its top, and the tour is not shown again. */
  const leave = useCallback(() => {
    setOut(true);
    document.querySelector(".screen .scroll")?.scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" });
    setTimeout(() => onDone(true), 180);
  }, [onDone]);
  // Escape leaves wherever the focus is, and Tab stays on the tour's own buttons (everything else is out of reach).
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") leave();
      if (e.key !== "Tab") return;
      const all = [...(panel.current?.querySelectorAll<HTMLElement>("button") ?? [])];
      if (!all.length) return;
      const here = all.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      all[(here + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [leave]);

  if (!stop) return null;
  const last = i === stops.length - 1;
  // The line goes under the lit part, or over it. Where neither side has the room, less of the part is lit and the
  // line goes under that: the line never covers what it is about, and its buttons are always on the screen.
  const GAP = 14;
  const need = tall + 2 * GAP;
  let lit = part;
  let top = GAP;
  if (part && size) {
    if (H - (part.y + part.h) >= need) top = part.y + part.h + GAP;
    else if (part.y >= need) top = part.y - GAP - tall;
    else {
      lit = { ...part, h: Math.max(64, Math.min(part.h, H - need - GAP - part.y)) };
      top = lit.y + lit.h + GAP;
    }
    top = Math.max(GAP, Math.min(top, H - tall - GAP));
  }
  const MOVE = "var(--t-move) var(--e-out)";
  return (
    <div
      ref={root}
      role="dialog"
      aria-label="사용법"
      aria-describedby="tour-says"
      style={{ position: "absolute", inset: 0, zIndex: 15, overflow: "hidden", touchAction: "none", animation: out ? "fade-out var(--t-fade) ease forwards" : undefined }}
    >
      {size && (
        <>
          {/* (with no part in sight the window is a point: the whole screen stays dim) */}
          <div
            key={still ? `lit${i}` : "lit"}
            aria-hidden="true"
            className="fade"
            style={{
              position: "absolute",
              left: lit ? lit.x : size.W / 2,
              top: lit ? lit.y : H / 2,
              width: lit ? lit.w : 0,
              height: lit ? lit.h : 0,
              borderRadius: lit ? Math.min(24, lit.h / 2) : 0,
              boxShadow: "0 0 0 200vmax rgb(30 28 24 / 0.4)",
              transition: still ? undefined : `left ${MOVE}, top ${MOVE}, width ${MOVE}, height ${MOVE}, border-radius ${MOVE}`,
            }}
          />
          <div
            key={still ? `says${i}` : "says"}
            ref={panel}
            className="fade"
            style={{ position: "absolute", left: 20, right: 20, top, maxHeight: H - 2 * GAP, overflowY: "auto", padding: "18px 18px 16px", borderRadius: 22, background: "var(--bg)", display: "flex", flexDirection: "column", gap: 16, transition: still ? undefined : `top ${MOVE}` }}
          >
            <div id="tour-says" aria-live="polite" style={{ padding: "0 4px", fontSize: 16, lineHeight: 1.55, wordBreak: "keep-all" }}>
              {stop.say(leader)}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
              <span aria-label={`${stops.length}개 중 ${i + 1}번째`} style={{ flex: 1, padding: "0 4px", fontSize: 13, color: "var(--meta)" }}>
                {i + 1} / {stops.length}
              </span>
              {!last && (
                <Btn type="button" onClick={leave} className="ups press t" style={{ height: 46, padding: "0 18px", borderRadius: 15, fontSize: 15, fontWeight: 500, color: "var(--sub)" }}>
                  건너뛰기
                </Btn>
              )}
              <Btn ref={next} type="button" onClick={() => (last ? leave() : setI(i + 1))} className="prim t" style={{ height: 46, padding: "0 22px", borderRadius: 15, fontSize: 15, fontWeight: 600, outline: "none" }}>
                {last ? "시작하기" : "다음"}
              </Btn>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------- 3. the assistant ---------- */
/** One thing said. The assistant's may end in a change it wants to make (`ask`: what would change), which waits for the person. */
type Turn = { who: "me" | "bot"; text: string; ask?: string[]; asked?: "wait" | "busy" | "done" | "off"; lost?: boolean };
/** A conversation: what was said, and the conversation as the server handed it out (h, signed by s), sent back with each message. */
type Talk = { turns: Turn[]; h?: string; s?: string; busy: boolean; stop?: AbortController };
// The conversations of this visit, one per band and profile. They live outside the screen: an answer on its way keeps
// arriving while the person looks at the schedule, and coming back to a conversation asks nothing again.
const talks = new Map<string, Talk>();
const talkSubs = new Set<() => void>();
const told = () => talkSubs.forEach((f) => f());
/** A failure the server put into words. */
class Told extends Error {}

/** Send the person's words (or ask for the opening briefing) and take the answer in as it is written. */
async function converse(talk: Talk, band: Band, me: Member, body: { brief: true } | { text: string }) {
  if (talk.busy) return;
  talk.busy = true;
  // a change still waiting to be allowed is passed over by writing on (the server tells the assistant so)
  const passed = talk.turns.filter((t) => t.asked === "wait");
  for (const t of passed) t.asked = "off";
  if ("text" in body) talk.turns.push({ who: "me", text: body.text });
  const turn: Turn = { who: "bot", text: "" };
  talk.turns.push(turn);
  const stop = (talk.stop = new AbortController());
  told();
  // the server sends something every few seconds while the model thinks: a long silence means the answer is lost
  let idle: ReturnType<typeof setTimeout> | undefined;
  const alive = () => {
    clearTimeout(idle);
    idle = setTimeout(() => stop.abort(), 25_000);
  };
  try {
    alive();
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ band: band.id, memberId: me.id, h: talk.h, s: talk.s, ...body }),
      cache: "no-store",
      signal: stop.signal,
    });
    if (!res.ok || !res.body) {
      const json = await res.json().catch(() => ({}));
      throw new Told(res.status < 500 && typeof json.error === "string" ? json.error : "");
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let rest = "";
    let end: { h: string; s: string; ask?: string[] } | null = null;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      alive();
      rest += dec.decode(value, { stream: true });
      const lines = rest.split("\n");
      rest = lines.pop() ?? "";
      for (const line of lines) {
        if (!line) continue;
        const ev = JSON.parse(line);
        if (ev.t === "d") {
          turn.text += ev.v;
          told();
        } else if (ev.t === "err") throw new Told(String(ev.v ?? ""));
        else if (ev.t === "end") end = ev;
      }
    }
    if (!end) throw new Told("");
    talk.h = end.h;
    talk.s = end.s;
    if (end.ask?.length) {
      turn.ask = end.ask;
      turn.asked = "wait";
    }
  } catch (e) {
    // what arrived stays, and the reason follows it (the server's words if it gave any)
    const said = (e instanceof Told && e.message) || "답을 받지 못했어요";
    // the conversation is where it was (the message was refused, or its answer was lost): a change that waited still waits
    for (const t of passed) t.asked = "wait";
    if (turn.text) talk.turns.push({ who: "bot", text: said, lost: true });
    else Object.assign(turn, { text: said, lost: true });
  } finally {
    clearTimeout(idle);
    talk.busy = false;
    talk.stop = undefined;
    told();
  }
}

function Chat({ band, me, reload, say, onBack }: { band: Band; me: Member; reload: () => Promise<unknown>; say: (m: string) => void; onBack: () => void }) {
  const key = `${band.id}:${me.id}`;
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    talkSubs.add(redraw);
    return () => void talkSubs.delete(redraw);
  }, []);
  /** Start a conversation (over): the assistant opens it with a briefing of the schedule. */
  const open = useCallback(() => {
    talks.get(key)?.stop?.abort();
    const talk: Talk = { turns: [], busy: false };
    talks.set(key, talk);
    converse(talk, band, me, { brief: true });
  }, [key, band, me]);
  useEffect(() => {
    if (!talks.has(key)) open();
    // (only when the conversation is another one: the profile's own details changing starts nothing)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const talk = talks.get(key);
  const turns = talk?.turns ?? [];
  const busy = !talk || talk.busy;

  // the list follows what is being written, unless the person has scrolled up to read
  const list = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  useLayoutEffect(() => {
    const el = list.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  });

  const [draft, setDraft] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const send = () => {
    const text = draft.trim();
    if (!text || !talk || talk.busy) return;
    setDraft("");
    stick.current = true;
    converse(talk, band, me, { text });
    field.current?.focus(); // the keyboard stays up for the next message
  };
  /** The person allows the change the assistant asked for: it is made now. */
  const allow = async (turn: Turn) => {
    if (!talk || talk.busy || turn.asked !== "wait") return;
    turn.asked = "busy";
    talk.busy = true;
    told();
    try {
      const kept = await save(() => api("/api/chat", "POST", { band: band.id, memberId: me.id, h: talk.h, s: talk.s, approve: true, ask: turn.ask }));
      talk.h = kept.h;
      talk.s = kept.s;
      turn.asked = "done";
    } catch (e) {
      turn.asked = "wait";
      say(why(e, "적용하지 못했어요"));
    }
    talk.busy = false;
    told();
    reload(); // the schedule behind this screen shows it (and, had the answer been lost, what the server has)
  };

  // The on-screen keyboard covers the bottom of the page without making the page shorter (iOS always, newer Android
  // too): the screen is lifted by what the keyboard covers, so the field stays just above it.
  const [lift, setLift] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const fit = () => {
      if (Math.abs(vv.scale - 1) > 0.01) return; // zoomed in by hand: not a keyboard
      const covered = Math.round(window.innerHeight - vv.height - vv.offsetTop);
      const up = covered > 60 ? covered : 0;
      setLift(up);
      // (a message at the bottom of the screen, such as "적용하지 못했어요", is lifted with it: it sits above --sheet)
      if (up) document.documentElement.style.setProperty("--sheet", `${up}px`);
      else document.documentElement.style.removeProperty("--sheet");
      if (vv.offsetTop > 0) window.scrollTo(0, 0); // the browser pushed the page up to show the field: it is already in view
    };
    fit();
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
      document.documentElement.style.removeProperty("--sheet");
    };
  }, []);

  const ROUND = { width: 40, height: 40, flexShrink: 0, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" } as const;
  const BAR = { height: 52, borderRadius: 16, fontSize: 15, fontWeight: 600 } as const;
  const SAID = { fontSize: 16, lineHeight: 1.6, whiteSpace: "pre-wrap", overflowWrap: "anywhere" } as const;
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", paddingBottom: lift }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 24px 12px" }}>
        <Btn type="button" aria-label="뒤로" onClick={onBack} className="ups press t rise" style={ROUND}>
          <Icon name="back" size={18} sw={2} />
        </Btn>
        <div className="rise" style={{ "--i": 1, flex: 1, minWidth: 0, fontSize: 17, fontWeight: 600, letterSpacing: -0.1 } as React.CSSProperties}>챗봇</div>
        <Btn type="button" aria-label="새 대화" onClick={open} className="ups press t rise" style={{ ...ROUND, "--i": 1, color: "var(--sub)" } as React.CSSProperties}>
          <Icon name="refresh" size={18} />
        </Btn>
      </div>
      <div
        ref={list}
        role="log"
        aria-busy={busy}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
        className="scroll rise"
        style={{ "--i": 2, flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain", padding: "12px 24px 20px", display: "flex", flexDirection: "column", gap: 20 } as React.CSSProperties}
      >
        {turns.map((t, i) =>
          t.who === "me" ? (
            <div key={i} className="fade" style={{ ...SAID, alignSelf: "flex-end", maxWidth: "84%", padding: "10px 16px", borderRadius: 18, background: "#e3e1dc", lineHeight: 1.5 }}>
              {t.text}
            </div>
          ) : (
            <div key={i} className="fade" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {t.text ? (
                <div style={{ ...SAID, color: t.lost ? "var(--meta)" : "var(--ink)" }}>{t.text}</div>
              ) : (
                !t.ask && (
                  <span role="status" aria-label="답을 쓰는 중" className="typing">
                    <i />
                    <i />
                    <i />
                  </span>
                )
              )}
              {t.ask && (
                <>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {t.ask
                      .flatMap((a) => a.split("\n"))
                      .map((line, j) => {
                        // "what · which days": the first part is the line's label
                        const at = line.indexOf(" · ");
                        return (
                          <div key={j} style={{ display: "flex", flexDirection: "column", gap: 2, marginTop: at > 0 && j ? 8 : 0 }}>
                            {at > 0 && <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: 0.2, color: "var(--meta)" }}>{line.slice(0, at)}</span>}
                            <span style={{ fontSize: 16, fontWeight: 600, lineHeight: 1.5 }}>{at > 0 ? line.slice(at + 3) : line}</span>
                          </div>
                        );
                      })}
                  </div>
                  {t.asked === "wait" || t.asked === "busy" ? (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                      <Btn
                        type="button"
                        disabled={t.asked === "busy"}
                        onClick={() => {
                          t.asked = "off";
                          told();
                        }}
                        className="ups press t"
                        style={BAR}
                      >
                        취소
                      </Btn>
                      <Btn type="button" disabled={t.asked === "busy"} onClick={() => allow(t)} className="prim t" style={BAR}>
                        적용
                      </Btn>
                    </div>
                  ) : (
                    // (as tall as the buttons it takes the place of, so nothing above it moves)
                    <div className="fade" style={{ height: BAR.height, display: "flex", alignItems: "center", fontSize: 13, color: "var(--meta)" }}>
                      {t.asked === "done" ? "적용했어요" : "적용하지 않았어요"}
                    </div>
                  )}
                </>
              )}
            </div>
          ),
        )}
      </div>
      <div className="rise" style={{ "--i": 3, display: "flex", alignItems: "center", gap: 12, padding: lift ? "8px 20px 10px" : "8px 20px calc(16px + env(safe-area-inset-bottom))" } as React.CSSProperties}>
        <input
          ref={field}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          // (Enter that only finishes a Korean syllable being composed sends nothing)
          onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && send()}
          enterKeyHint="send"
          maxLength={500}
          aria-label="메시지"
          placeholder="물어보기"
          autoComplete="off"
          className="in"
          style={{ flex: 1, minWidth: 0, height: 52, padding: "0 20px", border: 0, borderRadius: 26, outline: "none", fontSize: 16, color: "var(--ink)" }}
        />
        <Btn type="button" aria-label="보내기" inert={!draft.trim() || busy} onClick={send} className="ups press t" style={{ ...ROUND, width: 52, height: 52, color: "var(--sub)", opacity: !draft.trim() || busy ? 0.35 : 1 }}>
          <Icon name="send" size={20} sw={2} />
        </Btn>
      </div>
    </div>
  );
}

/* ---------- 2. schedule ---------- */
function Schedule({
  band,
  data,
  setData,
  me,
  reload,
  say,
  onProfile,
  onChat,
}: {
  band: Band;
  data: State;
  setData: React.Dispatch<React.SetStateAction<State | null>>;
  me: Member;
  reload: () => Promise<unknown>;
  say: (m: string) => void;
  onProfile: (icon: Element | null) => void;
  onChat?: () => void; // the way to the assistant, where there is one
}) {
  const today = data.today;
  const last = addDays(today, RANGE - 1);
  const [at, setAt] = useState(""); // the month on screen, as "year-month"; the first one until a month is chosen
  const [all, setAll] = useState(false); // leader's view: who picked which day
  const [sheet, setSheet] = useState<"none" | "day" | "filter">("none");
  const sheetEl = useRef<HTMLDivElement>(null);
  const scrimEl = useRef<HTMLButtonElement>(null);
  const closing = useRef(false);
  const afterClose = useRef<(() => void)[]>([]);
  // the sheet leaves on the same spring it arrived on, starting from wherever it is and at the finger's speed
  const closeSheet = (after?: () => void, v = 0) => {
    const el = sheetEl.current;
    if (after) afterClose.current.push(after);
    if (closing.current) return; // already on its way out
    const done = () => {
      closing.current = false;
      setSheet("none");
      afterClose.current.splice(0).forEach((f) => f());
    };
    if (!el) return done();
    closing.current = true;
    // aim a little below the screen: it is still moving when it goes out of sight, and nothing waits for a tail
    springSheet(el, scrimEl.current, sheetY(el), el.offsetHeight + 40, v).finished.then(done, done);
  };
  const quiet = useRef(false); // just after the sheet opens, a tap on it is the second half of the double tap that opened it
  useLayoutEffect(() => {
    const el = sheetEl.current;
    if (sheet === "none" || !el) return;
    springSheet(el, scrimEl.current, el.offsetHeight, 0);
    quiet.current = true;
    const timer = setTimeout(() => (quiet.current = false), 250);
    return () => {
      clearTimeout(timer);
      quiet.current = false;
    };
  }, [sheet]);
  // when what the open sheet shows changes size, its top glides from the old height to the new one (its foot stays on the edge)
  const sheetH = useRef(0);
  useLayoutEffect(() => {
    const el = sheetEl.current;
    const h = sheet !== "none" && el ? el.offsetHeight : 0;
    const h0 = sheetH.current;
    sheetH.current = h;
    if (h !== h0) document.documentElement.style.setProperty("--sheet", `${h}px`); // a toast stands above it (globals.css)
    if (!el || !h || !h0 || Math.abs(h - h0) < 1 || closing.current) return;
    // a glide still on its way: the new one starts from where that one has got to
    const was = el.getAnimations().filter((a) => a.id === GLIDE);
    const dy = h - h0 + (was.length ? glideY(el) : 0);
    was.forEach((a) => a.cancel());
    const o = { id: GLIDE, duration: reduced() ? 1 : 380, easing: E_OUT };
    el.animate([{ translate: `0 ${dy}px` }, { translate: "0 0" }], o);
    if (dy < 0) {
      // lifted off the edge: for now its colour reaches below it that much further than its usual 60px (globals.css),
      // which still covers a finger pulling it up meanwhile
      const s = -dy / 2;
      const fill = `0 ${60 + s}px 0 ${s}px ${getComputedStyle(el).backgroundColor}`;
      el.animate({ boxShadow: [fill, fill] }, o);
    }
  });
  useEffect(
    () => () => {
      document.documentElement.style.removeProperty("--sheet");
    },
    [],
  );
  const closeRef = useRef(closeSheet);
  useLayoutEffect(() => {
    closeRef.current = closeSheet;
  });
  useEffect(() => {
    if (sheet === "none") return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sheet]);
  const [day, setDay] = useState(today);
  const [room, setRoom] = useState<string | null>(null);
  const [spin, setSpin] = useState(false);
  const rooms = useMemo(() => roomsOf(band), [band]); // the rooms of the band's studios
  const [std, setStd] = useState<boolean[]>(() => {
    // which studios the filter shows, for every studio there is (each band sees its own): a fallback choice starts switched off
    const saved = store.get<boolean[]>("ujr.std2", store.get<boolean[]>("ujr.std", []).slice(0, 2));
    return STUDIOS.map((studio, i) => saved[i] ?? studio.usual);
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
  // A long list of rooms opens (and comes back after a booking is cancelled) with the chosen room in view: the buttons
  // at the foot act on it, wherever in the list it is.
  const listOpen = sheet === "day" && !conf.has(day);
  useLayoutEffect(() => {
    const el = sheetEl.current;
    const row = listOpen ? el?.querySelector<HTMLElement>('button[aria-pressed="true"]') : null;
    if (!el || !row) return;
    // no further than it takes: the row comes to rest just above the buttons (the last 16px above them fade out)
    const foot = el.querySelector<HTMLElement>("[data-foot]");
    const over = row.getBoundingClientRect().bottom - ((foot ?? el).getBoundingClientRect()[foot ? "top" : "bottom"] - 16);
    if (over > 0) el.scrollTop += over + 8;
  }, [listOpen, day]);

  const mine = avail.get(me.id) ?? new Set<string>();
  const openRooms = (d: string, filtered = true) => rooms.filter((r) => (!filtered || std[r.studio]) && open.has(`${r.id}|${d}`));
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
  const mi = Math.max(0, months.findIndex(([y, m]) => `${y}-${m}` === at));
  const show = (i: number) => setAt(`${months[i][0]}-${months[i][1]}`);
  const go = (n: number) => {
    const next = mi + n;
    if (next < 0 || next >= months.length) return;
    show(next);
  };
  // the sheet follows the finger: down to close it, a little way up against resistance
  const drag = useRef<{ id: number; y: number; y0: number; on: boolean; pts: [number, number][] } | null>(null);
  const onSheetStart = (e: React.TouchEvent) => {
    const el = sheetEl.current;
    const scrim = scrimEl.current;
    if (e.touches.length > 1) return; // a second finger changes nothing: the first one keeps the sheet
    drag.current = null;
    if (!el || !scrim || closing.current || el.scrollTop > 0) return;
    const y0 = sheetY(el);
    if (y0 > 0.5) {
      // caught while it is still on its way up: the spring stops under the finger (a glide runs on to its end)
      halt(el, scrim);
      el.style.transform = `translateY(${y0}px)`;
      scrim.style.opacity = String(1 - y0 / el.offsetHeight);
    }
    drag.current = { id: e.touches[0].identifier, y: e.touches[0].clientY - y0, y0, on: false, pts: [[e.timeStamp, y0]] };
  };
  const onSheetMove = (e: React.TouchEvent) => {
    const d = drag.current;
    const el = sheetEl.current;
    const scrim = scrimEl.current;
    const t = d && touchOf(e, d.id);
    if (!d || !t || !el || !scrim) return;
    let y = t.clientY - d.y;
    if (!d.on && Math.abs(y - d.y0) <= 4) return;
    d.on = true;
    if (y < 0) y = el.scrollHeight > el.clientHeight ? 0 : -rubber(-y);
    d.pts.push([e.timeStamp, y]);
    if (d.pts.length > 5) d.pts.shift();
    el.style.transform = `translateY(${y}px)`;
    scrim.style.opacity = String(1 - Math.max(0, y) / el.offsetHeight);
  };
  const onSheetEnd = (e: React.TouchEvent) => {
    const d = drag.current;
    const el = sheetEl.current;
    const scrim = scrimEl.current;
    if (d && touchOf(e, d.id)) return; // another finger left; the one being followed is still down
    drag.current = null;
    if (!d || !el || !scrim || (!d.on && d.y0 <= 0.5)) return;
    const y1 = d.pts[d.pts.length - 1][1];
    const v = speed(d.pts, e.timeStamp) * 1000; // px/s
    const dy = y1 - d.y0;
    if ((dy > 90 && v > -100) || (v > 500 && dy > 30)) {
      haptic();
      closeSheet(undefined, v);
    } else springSheet(el, scrim, y1, 0, v);
    el.style.transform = "";
    scrim.style.opacity = "";
  };
  // the months sit side by side on one track, and the track follows the finger
  const track = useRef<HTMLDivElement>(null);
  const pan = useRef<{ id: number; x: number; y: number; lock: 0 | 1 | 2; from: number; pts: [number, number][] } | null>(null);
  const onSwipeStart = (e: React.TouchEvent) => {
    if (e.touches.length > 1) return; // a second finger changes nothing: the first one keeps the months
    pan.current = { id: e.touches[0].identifier, x: e.touches[0].clientX, y: e.touches[0].clientY, lock: 0, from: 0, pts: [[e.timeStamp, 0]] };
  };
  const onSwipeMove = (e: React.TouchEvent) => {
    const p = pan.current;
    const el = track.current;
    const t = p && touchOf(e, p.id);
    if (!p || !t || !el) return;
    const dx = t.clientX - p.x;
    const dy = t.clientY - p.y;
    if (p.lock === 0) {
      if (Math.hypot(dx, dy) < 10) return;
      p.lock = Math.abs(dx) >= Math.abs(dy) * 1.5 ? 1 : 2; // sideways moves the months, anything else is a scroll
      if (p.lock !== 1) return;
      // caught while it is still sliding to a month: it carries on from where it is
      p.from = new DOMMatrix(getComputedStyle(el).transform).m41 + (mi * (el.offsetWidth + GAP)) / months.length - dx;
      el.style.transition = "none";
    }
    if (p.lock !== 1) return;
    const to = p.from + dx;
    const edge = (mi === 0 && to > 0) || (mi === months.length - 1 && to < 0);
    p.pts.push([e.timeStamp, dx]);
    if (p.pts.length > 5) p.pts.shift();
    el.style.transform = pageX(mi, months.length, edge ? Math.sign(to) * rubber(Math.abs(to)) : to);
  };
  const onSwipeEnd = (e: React.TouchEvent) => {
    const p = pan.current;
    const el = track.current;
    if (p && touchOf(e, p.id)) return; // another finger left; the one being followed is still down
    pan.current = null;
    if (!p || p.lock !== 1 || !el) return;
    const dx = p.pts[p.pts.length - 1][1];
    const v = speed(p.pts, e.timeStamp); // px/ms
    // far enough, or a quick flick the same way
    const n = Math.abs(dx) >= 44 || (Math.abs(v) > 0.4 && Math.abs(dx) > 12 && v * dx > 0) ? (dx < 0 ? 1 : -1) : 0;
    const next = Math.min(months.length - 1, Math.max(0, mi + n));
    // hand the track back to its CSS transition: it eases from under the finger to the page
    el.style.transition = "";
    el.style.transform = pageX(next, months.length);
    if (next !== mi) {
      haptic();
      show(next);
    }
  };

  /** Show day `d` as one I can come (`on`) or not. */
  const mark = (d: string, on: boolean) =>
    setData((s) => s && { ...s, availability: [...s.availability.filter((a) => !(a.member_id === me.id && a.day === d)), ...(on ? [{ member_id: me.id, day: d }] : [])] });
  // per day while its saves are on their way: how many, what the server has (as far as known), and whether one was lost
  const runs = useRef(new Map<string, { n: number; truth: boolean; lost: boolean }>());
  const toggle = async (d: string) => {
    const on = !mine.has(d);
    const run = runs.current.get(d) ?? { n: 0, truth: !on, lost: false };
    run.n++;
    runs.current.set(d, run);
    mark(d, on);
    try {
      await queue(() => api("/api/availability", "POST", { memberId: me.id, day: d, on }));
      run.truth = on;
    } catch (e) {
      run.lost = true;
      say(why(e, "저장하지 못했어요"));
    }
    if (--run.n > 0) return;
    runs.current.delete(d);
    if (!run.lost) return;
    mark(d, run.truth); // the day shows what the server has once its last save is back, also while offline
    reload();
  };

  const refresh = async () => {
    if (spin) return;
    setSpin(true);
    try {
      await api(`/api/poll?band=${band.id}`, "POST", undefined, 65_000); // the server asks Naver room by room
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
  const nextRoom = next && rooms.find((r) => r.id === next.room);
  const dday = next ? diffDays(next.day, today) : 0;
  const cands: string[] = [];
  for (let i = 0; i < RANGE && cands.length < 8; i++) {
    const d = addDays(today, i);
    if (isCand(d)) cands.push(d);
  }

  // rows that just dropped out of the list stay mounted while they fold away;
  // the ones there when the screen opens arrive with it, later ones open their own space
  // the studios with a free room that day; more than three would not fit on the line, so the first one stands for the rest
  const where = (d: string) => {
    const names = [...new Set(openRooms(d).map((r) => STUDIOS[r.studio].name))];
    return names.length > 3 ? `${names[0]} 외 ${names.length - 1}곳` : names.join(" · ");
  };
  const liveKey = cands.map((d) => `${d} ${where(d)}`).join(",");
  const [rows, setRows] = useState(() => cands.map((d) => ({ d, where: where(d), leaving: false, fresh: false })));
  const [seenKey, setSeenKey] = useState(liveKey);
  if (liveKey !== seenKey) {
    setSeenKey(liveKey);
    const gone = rows.filter((r) => !cands.includes(r.d)).map((r) => ({ ...r, leaving: true }));
    const stay = cands.map((d) => ({ d, where: where(d), leaving: false, fresh: rows.find((r) => r.d === d && !r.leaving)?.fresh ?? true }));
    setRows([...stay, ...gone].sort((a, b) => a.d.localeCompare(b.d)));
  }
  const anyLeaving = rows.some((r) => r.leaving);
  useEffect(() => {
    if (!anyLeaving) return;
    const t = setTimeout(() => setRows((r) => r.filter((x) => !x.leaving)), 400);
    return () => clearTimeout(t);
  }, [anyLeaving, seenKey]);

  const share = async (d: string) => {
    const text = notice(band, fmt(d, false), rooms.find((x) => x.id === conf.get(d)), location.origin);
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (e) {
        if (e instanceof Error && e.name === "AbortError") return; // the share sheet was closed: nothing more to do
      }
    }
    say((await copy(text)) ? "복사했어요. 단톡방에 붙여넣으세요" : "공유하지 못했어요");
  };

  const [undone, setUndone] = useState<Record<string, string>>({}); // the room of a day the leader cancelled, kept here
  const openDay = (d: string) => {
    setDay(d);
    // the choice is pinned now: a room that fills up later (because the leader booked it) stays the one chosen
    setRoom(conf.get(d) ?? undone[d] ?? openRooms(d)[0]?.id ?? null);
    setSheet("day");
  };

  // holding a day opens its sheet, whatever the day's state
  const hold = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  // true from the moment a hold opens the sheet until just after that finger has lifted:
  // whatever its lifting clicks on (the day, the scrim, a button of the sheet that rose under it) is not a tap
  const held = useRef(false);
  const afterHold = () => {
    held.current = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const over = () => {
      clearTimeout(timer);
      held.current = false;
      document.removeEventListener("pointerup", up, true);
      document.removeEventListener("pointercancel", up, true);
      document.removeEventListener("pointerdown", over, true);
    };
    const up = () => {
      timer = setTimeout(over, 300);
    };
    document.addEventListener("pointerup", up, true);
    document.addEventListener("pointercancel", up, true);
    document.addEventListener("pointerdown", over, true); // the next touch is a new one whatever happened
  };
  const stray = () => held.current || quiet.current;
  const endHold = () => {
    if (hold.current) clearTimeout(hold.current.timer);
    hold.current = null;
  };
  const startHold = (d: string, e: React.PointerEvent) => {
    endHold();
    hold.current = {
      x: e.clientX,
      y: e.clientY,
      timer: setTimeout(() => {
        hold.current = null;
        pan.current = null;
        afterHold();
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
  const dayRooms = openRooms(day); // free rooms in the studios the filter shows
  // the leader may have booked a room already, so a full room can still be picked by them
  const pick = (me.is_leader ? rooms : dayRooms).find((r) => r.id === room) ?? dayRooms[0] ?? null;
  // free rooms first; full ones are only listed for the leader, who may have booked one; the chosen room is always there
  const listed = [...dayRooms, ...(me.is_leader ? rooms.filter((r) => !dayRooms.includes(r) && (std[r.studio] || r.id === pick?.id)) : [])];
  // A band with many rooms sees them studio by studio, each studio's name above its rooms (the free ones, then the full
  // ones the same way); the buttons stay at the foot of the sheet while the list moves under them.
  const grouped = rooms.length > 12;
  const foot: React.CSSProperties = grouped ? { position: "sticky", bottom: 0, margin: "0 -20px", padding: "4px 20px calc(24px + env(safe-area-inset-bottom))", background: "var(--bg)" } : { paddingTop: 4 };
  // the rows fade out as they pass under the buttons; a tap on a row still showing through goes to the row
  // (--bg without its opacity: "transparent" passes through grey in some browsers)
  const fade = grouped && <span aria-hidden style={{ position: "absolute", left: 0, right: 0, top: -16, height: 16, pointerEvents: "none", background: "linear-gradient(to bottom, rgb(239 238 235 / 0), var(--bg))" }} />;
  const confRoom = rooms.find((r) => r.id === conf.get(day));

  /** Show day `d` as booked in `chosen`, or as not booked. */
  const book = (d: string, chosen: string | null) =>
    setData((s) => s && { ...s, rehearsals: [...s.rehearsals.filter((r) => r.day !== d), ...(chosen ? [{ day: d, room: chosen }] : [])].sort((a, b) => a.day.localeCompare(b.day)) });
  // the sheet goes first, then the day changes; if the server says no, the day is put back (or never changed)
  const confirm = async () => {
    if (!pick) return;
    const d = day;
    const chosen = pick.id;
    let refused = false; // the server said no before the sheet was out of the way: then nothing is shown as changed
    closeSheet(() => refused || book(d, chosen));
    try {
      await queue(() => api("/api/rehearsal", "POST", { memberId: me.id, day: d, room: chosen }));
    } catch (e) {
      refused = true;
      book(d, null);
      say(why(e, "확정하지 못했어요"));
      reload();
    }
  };
  const cancel = async () => {
    const d = day;
    const was = conf.get(d);
    if (!was) return;
    setUndone((u) => ({ ...u, [d]: was })); // opened again, the day starts on the room it had
    let refused = false;
    closeSheet(() => refused || book(d, null));
    try {
      await queue(() => api("/api/rehearsal", "DELETE", { memberId: me.id, day: d }));
    } catch (e) {
      refused = true;
      book(d, was);
      say(why(e, "취소하지 못했어요"));
      reload();
    }
  };

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <Btn type="button" data-tour="me" aria-label="프로필 바꾸기" inert={sheet !== "none"} onClick={(e) => onProfile(e.currentTarget.querySelector("[data-me]"))} style={{ display: "flex", alignItems: "center", gap: 10, padding: "16px 22px 8px", textAlign: "left" }}>
        <span style={{ width: 28, height: 42, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {/* it only fades in; when the icon travels here from the picker, this one stays hidden until that one lands */}
          <span data-me="" className="rise" style={{ "--rise": "0px", display: "flex" } as React.CSSProperties}>
            <Icon name={me.icon} size={26} sw={1.5} />
          </span>
        </span>
        <span className="rise" style={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: 1.2, color: "var(--meta)" }}>{band.name}</span>
          <span style={{ fontSize: 17, fontWeight: 600, letterSpacing: -0.1 }}>{me.name}</span>
        </span>
      </Btn>
      {onChat && (
        <Btn type="button" data-tour="chat" aria-label="챗봇" inert={sheet !== "none"} onClick={onChat} className="ups press t rise" style={{ ...KNOB, width: 42, height: 42, margin: "8px 22px 0 0", color: "var(--sub)" }}>
          <Icon name="chat" size={21} />
        </Btn>
      )}
      </div>

      <div className="scroll" inert={sheet !== "none"} style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "12px 0 calc(14px + env(safe-area-inset-bottom))" }}>
        <div className={`fold rise ${liveNext ? "open" : ""}`} style={{ "--i": 1 } as React.CSSProperties} inert={!liveNext}>
          <div style={{ overflow: "hidden", minHeight: 0 }}>
        {next && (
          <div className="up t card" style={{ margin: "10px 20px 22px", padding: "18px 16px 16px 20px", borderRadius: 22, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center" }}>
            <Btn type="button" className="cardbtn" onClick={later(() => openDay(next.day))} style={{ flex: 1, display: "flex", flexDirection: "column", gap: 3, textAlign: "left" }}>
              <span style={{ fontSize: 12, color: "var(--meta)", display: "flex", alignItems: "center", gap: 9 }}>
                다음 합주
                <span style={{ padding: "2px 8px", borderRadius: 6, background: "#FFE08A", color: "var(--ink)", fontWeight: 600 }}>
                  {dday === 0 ? "D-DAY" : `D-${dday}`}
                </span>
              </span>
              <span style={{ fontSize: 19, fontWeight: 600, letterSpacing: -0.2, marginTop: 2 }}>{fmt(next.day, true)} {band.hours[0]}:00</span>
            </Btn>
            <Btn type="button" aria-label="단톡방에 공유" onClick={() => share(next.day)} className="ups press t" style={{ width: 44, height: 44, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon name="share" size={20} />
            </Btn>
            </div>
            {nextRoom && <Place room={nextRoom} small />}
          </div>
        )}
          </div>
        </div>

        <div className="rise" style={{ "--i": 2, margin: "0 14px 0", display: "flex", flexDirection: "column" } as React.CSSProperties}>
          <div style={{ display: "flex", alignItems: "center", padding: "8px 0 12px 8px" }}>
            <div style={{ display: "grid", fontSize: 18, fontWeight: 600, letterSpacing: -0.2, marginRight: "auto" }}>
              {months.map(([y, m], i) => (
                <span key={`${y}-${m}`} className={`mtitle ${i === mi ? "on" : ""}`} aria-hidden={i !== mi} style={{ transform: `translateX(${(i - mi) * 12}px)` }}>
                  {y}년 {m + 1}월
                </span>
              ))}
            </div>
            {me.is_leader && (
              <Btn type="button" aria-label="멤버별 되는 날 보기" aria-pressed={all} onClick={() => setAll(!all)} className={`t ${all ? "sel" : "ups press"}`} style={{ ...KNOB, marginRight: 12, color: all ? "var(--ink)" : "var(--meta)" }}>
                <Icon name="users" size={17} sw={1.9} />
              </Btn>
            )}
            <Btn type="button" aria-label="합주실 현황 새로고침" onClick={refresh} className="ups press t" style={{ ...KNOB, marginRight: 12, color: "var(--meta)" }}>
              <Spinner on={spin}>
                <Icon name="refresh" size={17} sw={1.9} />
              </Spinner>
            </Btn>
            <Btn type="button" aria-label="이전 달" disabled={mi === 0} onClick={() => go(-1)} className="ups press t" style={{ ...KNOB, marginRight: 12, color: mi === 0 ? "var(--faint)" : "var(--ink)" }}>
              <Icon name="back" size={17} sw={2} />
            </Btn>
            <Btn type="button" aria-label="다음 달" disabled={mi >= months.length - 1} onClick={() => go(1)} className="ups press t" style={{ ...KNOB, marginRight: 6, color: mi >= months.length - 1 ? "var(--faint)" : "var(--ink)" }}>
              <Icon name="fwd" size={17} sw={2} />
            </Btn>
          </div>
          <div data-tour="cal" onTouchStart={onSwipeStart} onTouchMove={onSwipeMove} onTouchEnd={onSwipeEnd} onTouchCancel={onSwipeEnd} className={all ? "all" : ""} style={{ display: "flex", flexDirection: "column", touchAction: "pan-y", overflow: "hidden", margin: "0 -8px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", padding: "0 8px 4px", fontSize: 12, color: "var(--meta)", textAlign: "center" }}>
            {WD.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>
          <div ref={track} className="track" style={{ width: `calc(${months.length * 100}% + ${(months.length - 1) * GAP}px)`, gap: GAP, transform: pageX(mi, months.length) }}>
          {months.map(([year, month], pi) => {
            const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
            const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
            return (
          <div key={`${year}-${month}`} inert={pi !== mi} style={{ flex: 1, minWidth: 0, padding: "0 8px", display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gridTemplateRows: "repeat(6, 48px)" }}>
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
                  onPointerDown={inR ? (e) => startHold(d, e) : undefined}
                  onPointerMove={moveHold}
                  onPointerUp={endHold}
                  onPointerCancel={endHold}
                  onContextMenu={(e) => e.preventDefault()}
                  onClick={() => {
                    if (held.current) return;
                    if (isC || all) openDay(d);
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
                  {me.is_leader && inR && (
                    <span className="dots" style={{ "--r": Math.floor((first + i) / 7), position: "absolute", left: 0, right: 0, bottom: 0, display: "flex", justifyContent: "center", gap: 2 } as React.CSSProperties}>
                      {data.members.map((m) => (
                        <span key={m.id} style={{ width: 4, height: 4, borderRadius: "50%", background: avail.get(m.id)?.has(d) ? "var(--ink)" : "#D6D3CC" }} />
                      ))}
                    </span>
                  )}
                </Btn>
              );
            })}
          </div>
            );
          })}
          </div>
          </div>
          <div style={{ display: "grid" }}>
            {me.is_leader && (
            <div className="legend" aria-hidden={!all} style={{ opacity: all ? 1 : 0, minWidth: 0, display: "flex", alignItems: "center", gap: 8, padding: "10px 8px 0", minHeight: 24, fontSize: 12, color: "var(--meta)" }}>
              <span style={{ display: "flex", gap: 2, flexShrink: 0 }}>
                {data.members.map((m) => (
                  <span key={m.id} style={{ width: 4, height: 4, borderRadius: "50%", background: avail.get(m.id)?.size ? "var(--ink)" : "#D6D3CC" }} />
                ))}
              </span>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {data.members.map((m, i) => (
                  <Fragment key={m.id}>
                    {i > 0 && " · "}
                    <span style={{ color: avail.get(m.id)?.size ? undefined : "var(--faint)" }}>{m.name}</span>
                  </Fragment>
                ))}
              </span>
            </div>
            )}
          <div className="legend" aria-hidden={all} style={{ opacity: all ? 0 : 1, display: "flex", alignItems: "center", gap: 16, padding: "10px 8px 0", minHeight: 24, fontSize: 12, color: "var(--meta)" }}>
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
          </div>
        </div>

        <div data-tour="list" className="rise" style={{ "--i": 3 } as React.CSSProperties}>
        <div style={{ display: "flex", alignItems: "center", padding: "22px 0 12px 22px" }}>
          <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: -0.1, marginRight: "auto" }}>합주 가능한 날</div>
          <Btn type="button" aria-label="필터" onClick={later(() => setSheet("filter"))} className="t ups press" style={{ ...KNOB, marginRight: 20 }}>
            <Icon name="filter" size={18} />
          </Btn>
        </div>
        <div style={{ display: "flex", flexDirection: "column", padding: "2px 20px 10px" }}>
          {rows.map(({ d, where, leaving, fresh }) => (
            <Btn
              key={d}
              type="button"
              disabled={leaving}
              onClick={later(() => openDay(d))}
              className={`ups press t ${leaving ? "leave" : fresh ? "row-in" : ""}`}
              style={{ height: 64, flexShrink: 0, marginBottom: 14, padding: "0 14px 0 18px", borderRadius: 18, display: "flex", alignItems: "center", gap: 10, textAlign: "left" }}
            >
              <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 1 }}>
                <span style={{ fontSize: 16, fontWeight: 500 }}>{fmt(d, false)}</span>
                <span style={{ fontSize: 13, color: "var(--meta)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{where}</span>
              </span>
              <span style={{ color: "var(--faint)", display: "flex" }}>
                <Icon name="fwd" size={18} sw={2} />
              </span>
            </Btn>
          ))}
          {rows.length === 0 && <div className="fade" style={{ padding: "6px 4px", fontSize: 14, color: "var(--meta)" }}>아직 없어요</div>}
        </div>
        </div>
      </div>

      {sheet !== "none" && (
        <>
          <Btn
            ref={scrimEl}
            type="button"
            aria-label="닫기"
            onClickCapture={(e) => {
              if (!stray()) return;
              e.preventDefault(); // the finger that opened the sheet lifting over the scrim: no tick, no close
              e.stopPropagation();
            }}
            onClick={() => closeSheet()}
            className="scrim" style={{ position: "absolute", inset: 0, background: "rgba(30,28,24,0.32)", cursor: "default" }} />
          {/* not aria-modal: the page behind is inert already, and a screen reader has to be able to reach 닫기 above */}
          <div
            ref={sheetEl}
            role="dialog"
            aria-label={sheet === "day" ? fmt(day, true) : "필터"}
            onClickCapture={(e) => {
              if (!stray()) return;
              e.preventDefault();
              e.stopPropagation();
            }}
            onTouchStart={onSheetStart}
            onTouchMove={onSheetMove}
            onTouchEnd={onSheetEnd}
            onTouchCancel={onSheetEnd}
            className="sheet"
            style={{ position: "absolute", left: 0, right: 0, bottom: 0, background: "var(--bg)", borderRadius: "28px 28px 0 0", padding: sheet === "day" && grouped ? "10px 20px 0" : "10px 20px calc(24px + env(safe-area-inset-bottom))", display: "flex", flexDirection: "column", gap: sheet === "day" ? 14 : 0, maxHeight: "86%", overflowY: "auto", overscrollBehavior: "contain" }}
          >
            <div style={{ alignSelf: "center", width: 36, height: 4, borderRadius: 2, background: "#D9D7D2", flexShrink: 0 }} />
            {sheet === "day" ? (
              <>
                <div style={{ display: "flex", flexDirection: "column", gap: 3, paddingTop: 6 }}>
                  <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: -0.2 }}>{fmt(day, true)}</div>
                  <div style={{ fontSize: 14, color: "var(--sub)" }}>
                    {hoursText(band)} · {isConf ? "확정" : out.length === 0 ? `${data.members.length}명 모두 가능` : `${out.join(", ")} 불가`}
                  </div>
                </div>
                {isConf && confRoom && <Place room={confRoom} />}
                {!isConf && (
                  <div style={{ display: "flex", flexDirection: "column", paddingBottom: 4 }}>
                    {!me.is_leader && dayRooms.length === 0 && <div style={{ height: 54, padding: "0 4px", display: "flex", alignItems: "center", fontSize: 15, color: "var(--meta)" }}>빈 방이 없어요</div>}
                    {listed.map((r, i) => {
                      const isOpen = open.has(`${r.id}|${day}`);
                      const can = isOpen || me.is_leader;
                      const on = can && pick?.id === r.id;
                      return (
                        <Fragment key={r.id}>
                          {grouped && (listed[i - 1]?.studio !== r.studio || i === dayRooms.length) && (
                            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--meta)", padding: i ? "16px 4px 2px" : "4px 4px 2px" }}>{STUDIOS[r.studio].name}</div>
                          )}
                          <Btn
                            type="button"
                            aria-pressed={on}
                            aria-label={grouped ? `${r.name} ${isOpen ? r.price : "마감"}` : undefined}
                            disabled={!can}
                            onClick={() => setRoom(r.id)}
                            style={{ height: 54, padding: "0 4px", display: "flex", alignItems: "center", gap: 8, textAlign: "left", fontSize: 16, color: isOpen || on ? "var(--ink)" : "var(--faint)", fontWeight: on ? 600 : 400 }}
                          >
                            <span className={can ? `knob t ${on ? "sel" : "ups"}` : ""} style={{ width: 26, height: 26, borderRadius: "50%", flexShrink: 0 }} />
                            <span style={{ marginRight: "auto", paddingLeft: 8 }}>{grouped ? r.label : r.name}</span>
                            <span style={{ fontSize: 14 }}>{isOpen ? r.price : "마감"}</span>
                          </Btn>
                        </Fragment>
                      );
                    })}
                  </div>
                )}
                {!isConf && pick && (
                  <div data-foot className={grouped ? "fade" : undefined} style={{ display: "grid", gridTemplateColumns: me.is_leader ? "repeat(2, minmax(0, 1fr))" : "1fr", gap: 14, ...foot }}>
                    {fade}
                    <Out href={bookUrl(band, pick, day)} className="ups press t" style={{ height: 52, borderRadius: 16, fontSize: 15, fontWeight: 500, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      네이버 예약
                    </Out>
                    {me.is_leader && (
                      <Btn type="button" onClick={confirm} className="prim t" style={{ height: 52, borderRadius: 16, fontSize: 15, fontWeight: 600 }}>
                        확정
                      </Btn>
                    )}
                  </div>
                )}
                {grouped && !isConf && !pick && <div style={{ height: "calc(10px + env(safe-area-inset-bottom))", flexShrink: 0 }} />}
                {isConf && (
                  <div style={{ display: "grid", gridTemplateColumns: me.is_leader ? "repeat(2, minmax(0, 1fr))" : "1fr", gap: 14, ...foot }}>
                    {fade}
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
                {band.studios.map((i) => (
                  <Row
                    key={i}
                    label={STUDIOS[i].name}
                    on={std[i]}
                    onToggle={() => {
                      const nextStd = std.map((v, j) => (j === i ? !v : v));
                      if (!band.studios.some((j) => nextStd[j])) return; // one of the band's studios stays on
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
