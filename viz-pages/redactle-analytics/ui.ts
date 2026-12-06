/** Small helpers shared by every tab: colours, scales, axis ticks, playhead lines, tooltips. */
import { esc, must } from "@viz/kit";
import type { GuessClass, Loaded } from "./model.js";
import type { Player } from "./types.js";
import { fmtClock } from "./model.js";

/** Playhead: k guesses have been made, T ms into the game. */
export type PH = { k: number; T: number };
export type Ctx = {
  L: Loaded;
  all: Loaded[];
  ph: PH;
  seek: (k: number) => void;
  /** jump to a game's Article replay at guess k */
  open: (gameId: string, k: number) => void;
};
export type TabApi = { onPlayhead?: (ph: PH) => void };
export type TabFn = (el: HTMLElement, c: Ctx) => TabApi;
export type Axis = "time" | "guess";

const PLAYER_COLORS: Record<number, string> = {
  95: "var(--c5)",
  689: "var(--c1)",
  453: "var(--c4)",
  918: "var(--c7)",
  396: "var(--c8)",
  // the meaning-free slots are used up: these three borrow the amber, green and red aliases
  70: "var(--c3)",
  994: "var(--c2)",
  852: "var(--c6)",
};
export const pcolor = (id: number): string => PLAYER_COLORS[id] ?? "var(--muted)";
export const CLASS_COLOR: Record<GuessClass, string> = {
  word: "var(--good)",
  place: "var(--accent)",
  number: "var(--c7)",
  near: "var(--warn)",
  miss: "var(--faint)",
};

export const playerOf = (L: Loaded, id: number): Player | undefined =>
  L.game.players.find((p) => p.id === id);
export const who = (L: Loaded, id: number): string => {
  const p = playerOf(L, id);
  return p ? `${p.emoji} ${p.label}` : `Player ${id}`;
};

export const linear = (d0: number, d1: number, r0: number, r1: number): ((v: number) => number) => {
  return (v) => (d1 === d0 ? r0 : r0 + ((v - d0) / (d1 - d0)) * (r1 - r0));
};

/** "nice" tick values from 0 to max */
export const niceTicks = (max: number, want = 5): number[] => {
  const raw = max / want;
  const mag = 10 ** Math.floor(Math.log10(raw || 1));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = 0; v <= max + 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return out;
};
export const timeTicks = (maxMs: number): number[] => {
  const steps = [30, 60, 120, 300, 600, 900, 1800, 3600].map((s) => s * 1000);
  const step = steps.find((s) => maxMs / s <= 8) ?? 3600_000;
  const out: number[] = [];
  for (let v = 0; v <= maxMs; v += step) out.push(v);
  return out;
};

/** Stack levels (0…levels-1) so labels anchored at nearby x positions don't overlap. */
export const labelLevels = (xs: number[], minGap: number, levels = 4): number[] => {
  const last = Array.from({ length: levels }, () => -Infinity);
  const out = Array.from({ length: xs.length }, () => 0);
  const order = xs.map((x, i) => [x, i] as const).toSorted((a, b) => a[0] - b[0]);
  for (const [x, i] of order) {
    const free = last.findIndex((v) => x - v >= minGap);
    const level = free >= 0 ? free : last.indexOf(Math.min(...last));
    out[i] = level;
    last[level] = x;
  }
  return out;
};

export const tipAttr = (s: string): string => `data-tip="${esc(s)}"`;
export const markAttr = (id: string, label: string): string =>
  `data-viz-id="${esc(id)}" data-label="${esc(label)}"`;

/** x-value (domain) of guess n on the chosen axis */
export const xOf = (L: Loaded, axis: Axis, n: number): number =>
  axis === "time" ? must(L.t[n]) : n;
export const xMax = (L: Loaded, axis: Axis): number =>
  axis === "time" ? L.game.timing.durationMs : L.game.guesses.length;
export const axisTicks = (L: Loaded, axis: Axis): number[] =>
  axis === "time" ? timeTicks(xMax(L, axis)) : niceTicks(xMax(L, axis), 8);
export const axisLabel = (axis: Axis, v: number): string =>
  axis === "time" ? fmtClock(v) : String(v);
export const phValue = (axis: Axis, ph: PH): number => (axis === "time" ? ph.T : ph.k);

/** A vertical playhead line; `placePlayheads` moves every one of them when the playhead moves. */
export const playheadLine = (
  axis: Axis,
  d1: number,
  r0: number,
  r1: number,
  y0: number,
  y1: number,
  ph: PH,
): string => {
  const x = linear(0, d1, r0, r1)(phValue(axis, ph));
  return `<line class="ph" data-ph="${axis}" data-d1="${d1}" data-r0="${r0}" data-r1="${r1}" x1="${x}" x2="${x}" y1="${y0}" y2="${y1}"></line>`;
};
export const placePlayheads = (root: ParentNode, ph: PH): void => {
  for (const el of root.querySelectorAll<SVGLineElement>("line.ph")) {
    const d1 = Number(el.dataset["d1"]);
    const r0 = Number(el.dataset["r0"]);
    const r1 = Number(el.dataset["r1"]);
    const x = linear(0, d1, r0, r1)(phValue(el.dataset["ph"] === "time" ? "time" : "guess", ph));
    el.setAttribute("x1", String(x));
    el.setAttribute("x2", String(x));
  }
};

export const axisToggle = (axis: Axis, canTime: boolean): string =>
  `<div class="seg" role="group" aria-label="x axis">
     <button data-axis="time" aria-pressed="${axis === "time"}" ${canTime ? "" : 'disabled title="this game has no per-guess times"'}>time</button>
     <button data-axis="guess" aria-pressed="${axis === "guess"}">guess #</button>
   </div>`;

export const card = (label: string, value: string, sub = "", id = ""): string =>
  `<div class="stat-card" ${id ? markAttr(id, label) : ""}><div class="k">${esc(label)}</div><div class="v">${value}</div><div class="s">${sub}</div></div>`;

export const section = (title: string, cap: string, body: string, extra = ""): string =>
  `<section class="panel"><div class="sec-head"><h2>${esc(title)}</h2>${extra}</div><p class="cap">${cap}</p>${body}</section>`;

export const legendOf = (L: Loaded, ids = L.game.players.map((p) => p.id)): string =>
  `<div class="legend">${ids.map((id) => `<span class="legend-item"><span class="swatch" style="background:${pcolor(id)}"></span>${esc(who(L, id))}</span>`).join("")}</div>`;

/** the one floating tooltip, driven by data-tip on any element */
export const installTooltip = (root: HTMLElement): void => {
  const tip = document.createElement("div");
  tip.className = "tip";
  tip.hidden = true;
  document.body.append(tip);
  const find = (t: EventTarget | null) =>
    t instanceof Element ? t.closest<HTMLElement | SVGElement>("[data-tip]") : null;
  // Only write `hidden` when it changes: the server's presence layer observes it page-wide, so a write per mouse move is costly.
  root.addEventListener("pointermove", (e) => {
    const el = find(e.target);
    if (!el) {
      if (!tip.hidden) tip.hidden = true;
      return;
    }
    tip.textContent = el.dataset["tip"] ?? "";
    if (tip.hidden) tip.hidden = false;
    const w = tip.offsetWidth;
    tip.style.left = `${Math.min(e.clientX + 14, window.innerWidth - w - 8)}px`;
    tip.style.top = `${e.clientY + 16}px`;
  });
  root.addEventListener("pointerleave", () => {
    if (!tip.hidden) tip.hidden = true;
  });
};
