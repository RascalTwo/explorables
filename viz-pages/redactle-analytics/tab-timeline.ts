/** Timeline tab: how the article opened up, who was in the room, and every guess as a dot on a lane. */
import { esc, must } from "@viz/kit";
import type { Loaded } from "./model.js";
import { fmtClock, pct, playerStats } from "./model.js";
import type { Axis, Ctx, PH, TabFn } from "./ui.js";
import {
  axisLabel,
  axisTicks,
  axisToggle,
  labelLevels,
  legendOf,
  linear,
  markAttr,
  pcolor,
  placePlayheads,
  playheadLine,
  section,
  tipAttr,
  who,
  xMax,
  xOf,
} from "./ui.js";

const W = 1100;

/** Words revealed (as % of the words hidden at the start), stacked by who found them. */
export const stackedArea = (
  L: Loaded,
  axis: Axis,
  ph: PH,
  o: { h: number; labels: boolean },
): string => {
  const N = L.game.guesses.length;
  const pad = { l: 46, r: 16, t: 16, b: 26 };
  const H = o.h;
  const top = Math.max(0.05, Math.ceil((must(L.cum[N]) / L.denom) * 20) / 20);
  const x = linear(0, xMax(L, axis), pad.l, W - pad.r);
  const y = linear(0, top, H - pad.b, pad.t);
  const order = playerStats(L)
    .filter((s) => s.newWords > 0)
    .toSorted((a, b) => b.newWords - a.newWords)
    .map((s) => s.player.id);
  const xs = Array.from({ length: N + 1 }, (_, i) => x(xOf(L, axis, i)));
  const xEnd = x(xMax(L, axis));
  const level = (ids: number[], i: number) =>
    ids.reduce((s, id) => s + must(must(L.cumBy.get(id))[i]), 0) / L.denom;
  const stepPath = (ids: number[]): [number, number][] => {
    const pts: [number, number][] = [[must(xs[0]), y(level(ids, 0))]];
    for (let i = 1; i <= N; i++)
      pts.push([must(xs[i]), y(level(ids, i - 1))], [must(xs[i]), y(level(ids, i))]);
    pts.push([xEnd, y(level(ids, N))]);
    return pts;
  };
  const areas = order
    .map((id, j) => {
      const upper = stepPath(order.slice(0, j + 1));
      const lower = stepPath(order.slice(0, j)).toReversed();
      const d =
        [...upper, ...lower]
          .map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`)
          .join("") + "Z";
      return `<path d="${d}" fill="${pcolor(id)}" fill-opacity=".72" stroke="${pcolor(id)}" stroke-width="1" ${markAttr(`area-${id}`, `Words revealed by ${who(L, id)}`)}></path>`;
    })
    .join("");
  const yTicks = Array.from({ length: Math.round(top / 0.05) + 1 }, (_, i) => i * 0.05).filter(
    (_, i, a) => a.length <= 6 || i % 2 === 0,
  );
  const grid = yTicks
    .map(
      (v) =>
        `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" class="grid"></line><text x="${pad.l - 6}" y="${y(v) + 4}" text-anchor="end" class="tick">${pct(v)}</text>`,
    )
    .join("");
  const xt = axisTicks(L, axis)
    .map(
      (v) =>
        `<text x="${x(v)}" y="${H - 8}" text-anchor="middle" class="tick">${axisLabel(axis, v)}</text>`,
    )
    .join("");
  const strips = L.game.guesses
    .map((g, i) => {
      const x0 = must(xs[g.n]);
      const x1 = i + 1 < N ? must(xs[g.n + 1]) : xEnd;
      const tip = `#${g.n} · ${fmtClock(must(L.t[g.n]))} · ${who(L, g.p)}\n“${g.w}” → ${g.h} hit${g.h === 1 ? "" : "s"}, ${L.newWords[g.n]} new\nopen: ${pct(must(L.cum[g.n]) / L.denom, 1)}`;
      return `<rect x="${x0.toFixed(1)}" y="${pad.t}" width="${Math.max(1.5, x1 - x0).toFixed(1)}" height="${H - pad.t - pad.b}" fill="transparent" class="strip" data-seek="${g.n}" ${tipAttr(tip)} ${markAttr(`strip-${g.n}`, `Guess ${g.n}: ${g.w}`)}></rect>`;
    })
    .join("");
  const big = o.labels
    ? L.game.guesses
        .toSorted((a, b) => must(L.newWords[b.n]) - must(L.newWords[a.n]))
        .slice(0, 7)
        .filter((g) => must(L.newWords[g.n]) >= 20)
    : [];
  const bigLevel = labelLevels(
    big.map((g) => must(xs[g.n])),
    74,
    4,
  );
  const finds = o.labels
    ? big
        .map((g, j) => {
          const px = must(xs[g.n]);
          const py = y(must(L.cum[g.n]) / L.denom);
          const dy = 14 + must(bigLevel[j]) * 13;
          return `<circle cx="${px}" cy="${py}" r="3.5" class="find-dot"></circle><text x="${px - 6}" y="${py - dy}" text-anchor="end" class="find">${esc(g.w)} +${L.newWords[g.n]}</text>`;
        })
        .join("")
    : "";
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Stacked area of words revealed over ${axis === "time" ? "time" : "guesses"}, by player">
    ${grid}${xt}<line x1="${pad.l}" x2="${W - pad.r}" y1="${H - pad.b}" y2="${H - pad.b}" class="axis"></line>
    ${areas}${finds}${playheadLine(axis, xMax(L, axis), pad.l, W - pad.r, pad.t, H - pad.b, ph)}${strips}</svg>`;
};

/** Who was in the room, as thin bars under the chart. */
const presence = (L: Loaded, axis: Axis): string => {
  if (axis !== "time" || L.game.timing.kind !== "recorded") return "";
  const dur = L.game.timing.durationMs;
  const x = linear(0, dur, 46, W - 16);
  const rows = L.game.players.map((p, i) => {
    const y = 6 + i * 18;
    const x0 = x(p.joinedMs ?? 0);
    const x1 = x(Math.min(dur, p.leftMs ?? dur));
    const first = L.game.guesses.find((g) => g.p === p.id);
    const label = `${p.emoji} ${p.label}`;
    return `<text x="40" y="${y + 9}" text-anchor="end" class="tick">${p.emoji}</text>
      <rect x="${x0}" y="${y}" width="${Math.max(2, x1 - x0)}" height="12" rx="3" fill="${pcolor(p.id)}" fill-opacity="${first ? 0.55 : 0.2}" stroke="${pcolor(p.id)}" ${markAttr(`presence-${p.id}`, `${label} in the room`)}
        ${tipAttr(`${label}\nin the room ${fmtClock(p.joinedMs ?? 0)} – ${fmtClock(Math.min(dur, p.leftMs ?? dur))}\n${first ? `first guess at ${fmtClock(must(first.t))}` : "never guessed (watching)"}`)}></rect>
      ${first ? `<circle cx="${x(must(first.t))}" cy="${y + 6}" r="3" fill="var(--text)"></circle>` : `<text x="${x0 + 6}" y="${y + 10}" class="tick">watching</text>`}`;
  });
  return `<svg viewBox="0 0 ${W} ${12 + L.game.players.length * 18}" width="100%" role="img" aria-label="Who was in the room, and when each player first guessed">${rows.join("")}</svg>`;
};

/** One lane per player; a dot per guess, sized by the new words it opened. */
const lanes = (L: Loaded, axis: Axis, ph: PH): string => {
  const pad = { l: 46, r: 16, t: 10, b: 26 };
  const laneH = 46;
  const players = L.game.players.filter((p) => L.game.guesses.some((g) => g.p === p.id));
  const H = pad.t + pad.b + players.length * laneH;
  const x = linear(0, xMax(L, axis), pad.l, W - pad.r);
  const maxNew = Math.max(...L.newWords);
  const r = (n: number) => 3 + Math.sqrt(n / maxNew) * 13;
  const grid = axisTicks(L, axis)
    .map(
      (v) =>
        `<line x1="${x(v)}" x2="${x(v)}" y1="${pad.t}" y2="${H - pad.b}" class="grid"></line><text x="${x(v)}" y="${H - 8}" text-anchor="middle" class="tick">${axisLabel(axis, v)}</text>`,
    )
    .join("");
  const rows = players
    .map((p, i) => {
      const cy = pad.t + i * laneH + laneH / 2 + 6;
      const mine = L.game.guesses.filter((g) => g.p === p.id);
      const labelled = mine.filter((g) => must(L.newWords[g.n]) >= 25);
      const lv = labelLevels(
        labelled.map((g) => x(xOf(L, axis, g.n))),
        46,
        2,
      );
      const dots = mine
        .map((g) => {
          const nw = must(L.newWords[g.n]);
          const tip = `#${g.n} · ${fmtClock(must(L.t[g.n]))} · ${who(L, g.p)}\n“${g.w}” → ${g.h} hits, ${nw} new`;
          const fill = nw > 0 ? pcolor(p.id) : "none";
          const stroke =
            g.h > 0 && nw === 0 ? pcolor(p.id) : nw > 0 ? pcolor(p.id) : "var(--faint)";
          return `<circle cx="${x(xOf(L, axis, g.n)).toFixed(1)}" cy="${cy}" r="${(nw > 0 ? r(nw) : 3).toFixed(1)}" fill="${fill}" fill-opacity=".8" stroke="${stroke}" stroke-width="1.2" data-seek="${g.n}" ${tipAttr(tip)} ${markAttr(`dot-${g.n}`, `Guess ${g.n}: ${g.w}`)}></circle>${
            nw >= 25
              ? `<text x="${x(xOf(L, axis, g.n)).toFixed(1)}" y="${cy - r(nw) - 3 - (lv[labelled.indexOf(g)] ?? 0) * 11}" text-anchor="middle" class="find">${esc(g.w)}</text>`
              : ""
          }`;
        })
        .join("");
      return `<line x1="${pad.l}" x2="${W - pad.r}" y1="${cy}" y2="${cy}" class="lane"></line><text x="40" y="${cy + 5}" text-anchor="end" class="emoji">${p.emoji}</text>${dots}`;
    })
    .join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="One lane per player, a dot per guess sized by new words revealed">${grid}${rows}${playheadLine(axis, xMax(L, axis), pad.l, W - pad.r, pad.t, H - pad.b, ph)}</svg>`;
};

let axisState: Axis | null = null;

export const timeline: TabFn = (el, c: Ctx) => {
  const { L } = c;
  const canTime = L.game.timing.kind === "recorded";
  if (axisState === null || (axisState === "time" && !canTime))
    axisState = canTime ? "time" : "guess";
  let cur = c.ph;
  const draw = () => {
    const axis = must(axisState);
    el.innerHTML =
      section(
        "How the article opened up",
        `Each colour is a player; height is the share of the article's hidden words their guesses had unmasked by then. A <b>vertical jump</b> is one guess opening many words. Hover any column for the guess, click to move the playhead there.${
          canTime
            ? ""
            : " <b>Per-guess times were not captured for this game</b>, so the x-axis is guess number."
        }`,
        `${stackedArea(L, axis, cur, { h: 340, labels: true })}${legendOf(
          L,
          L.game.players.filter((p) => must(must(L.cumBy.get(p.id)).at(-1)) > 0).map((p) => p.id),
        )}${presence(L, axis)}`,
        axisToggle(axis, canTime),
      ) +
      section(
        "Every guess, by player",
        "One lane per player who guessed. A <b>filled dot</b> opened new words (area ∝ words opened); a <b>ring in the player's colour</b> scored hits on words already open; a <b>grey ring</b> missed. Gaps in a lane are that player thinking, or watching someone else.",
        lanes(L, axis, cur),
      );
  };
  el.addEventListener("click", (e) => {
    const b =
      e.target instanceof Element ? e.target.closest<HTMLButtonElement>("button[data-axis]") : null;
    if (!b || b.disabled) return;
    axisState = b.dataset["axis"] === "time" ? "time" : "guess";
    draw();
  });
  draw();
  return {
    onPlayhead(ph) {
      cur = ph;
      placePlayheads(el, ph);
    },
  };
};
