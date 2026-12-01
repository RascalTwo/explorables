/** Compare tab: the games side by side, and the people who played in more than one. */
import { esc, must } from "@viz/kit";
import type { Loaded } from "./model.js";
import { fmtClock, fmtSecs, median, milestones, pct, playerStats } from "./model.js";
import { priorCurve } from "./tab-efficiency.js";
import type { Ctx, TabFn } from "./ui.js";
import { linear, markAttr, niceTicks, pcolor, section, tipAttr } from "./ui.js";

const W = 1100;
const GAME_COLOR = ["var(--accent)", "var(--c4)", "var(--c5)", "var(--c3)", "var(--c7)"];

const overlay = (all: Loaded[]): string => {
  const maxN = Math.max(...all.map((L) => L.game.guesses.length));
  const top = Math.max(
    0.05,
    Math.ceil(Math.max(...all.map((L) => must(L.cum.at(-1)) / L.denom)) * 20) / 20,
  );
  const pad = { l: 46, r: 16, t: 14, b: 28 };
  const H = 320;
  const x = linear(0, maxN, pad.l, W - pad.r);
  const y = linear(0, top, H - pad.b, pad.t);
  const grid = Array.from({ length: Math.round(top / 0.05) + 1 }, (_, i) => i * 0.05)
    .filter((_, i, a) => a.length <= 6 || i % 2 === 0)
    .map(
      (v) =>
        `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" class="grid"></line><text x="${pad.l - 6}" y="${y(v) + 4}" text-anchor="end" class="tick">${pct(v)}</text>`,
    )
    .join("");
  const xt = niceTicks(maxN, 8)
    .map((v) => `<text x="${x(v)}" y="${H - 8}" text-anchor="middle" class="tick">${v}</text>`)
    .join("");
  const paths = all
    .map((L, gi) => {
      const col = must(GAME_COLOR[gi % GAME_COLOR.length]);
      const d = L.cum
        .map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v / L.denom).toFixed(1)}`)
        .join("");
      const base = priorCurve(L);
      const bd = base
        ?.slice(0, L.game.guesses.length + 1)
        .map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
        .join("");
      const end = L.game.guesses.length;
      return `<path d="${d}" fill="none" stroke="${col}" stroke-width="3" ${markAttr(`cmp-${L.game.id}`, `${L.game.title} reveal curve`)}></path>
        ${bd ? `<path d="${bd}" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="2 4" opacity=".85" ${markAttr(`cmp-base-${L.game.id}`, `${L.game.title} naive common-words guesser`)}></path>` : ""}
        <circle cx="${x(end)}" cy="${y(must(L.cum[end]) / L.denom)}" r="4.5" fill="${col}" ${tipAttr(`${L.game.title}: ${pct(must(L.cum[end]) / L.denom, 1)} open after ${end} guesses, then the title`)}></circle>`;
    })
    .join("");
  const legend = `<div class="legend">${all.map((L, gi) => `<span class="legend-item"><span class="swatch" style="background:${GAME_COLOR[gi % GAME_COLOR.length]}"></span>${esc(L.game.title)}${L.game.oracle ? " (dotted = naive common-words guesser on the same article)" : ""}</span>`).join("")}</div>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Share of the article opened by guess number, every game">${grid}${xt}${paths}</svg>${legend}`;
};

export const compare: TabFn = (el, c: Ctx) => {
  const kpis: [string, (L: Loaded) => string][] = [
    ["Guesses", (L) => String(L.game.guesses.length)],
    [
      "Game length",
      (L) =>
        `${fmtClock(L.game.timing.durationMs)}${L.game.timing.kind === "recorded" ? "" : " (total only)"}`,
    ],
    [
      "Guessers",
      (L) => String(L.game.players.filter((p) => L.game.guesses.some((g) => g.p === p.id)).length),
    ],
    [
      "Scored a hit",
      (L) => pct(L.game.guesses.filter((g) => g.h > 0).length / L.game.guesses.length),
    ],
    ["Hidden words opened by guesses", (L) => pct(must(L.cum.at(-1)) / L.denom, 1)],
    ["New words per guess", (L) => (must(L.cum.at(-1)) / L.game.guesses.length).toFixed(1)],
    ["Guesses to 5% open", (L) => String(must(milestones(L, [0.05])[0]).k ?? "never")],
    ["Guesses to 10% open", (L) => String(must(milestones(L, [0.1])[0]).k ?? "never")],
    [
      "Place-name probes",
      (L) => pct(L.classes.filter((k) => k === "place").length / L.game.guesses.length),
    ],
    ["Near-misses", (L) => String(L.classes.filter((k) => k === "near").length)],
    [
      "Median pause between guesses",
      (L) =>
        L.game.timing.kind === "recorded"
          ? fmtSecs(median(L.game.guesses.slice(1).map((g) => must(L.t[g.n]) - must(L.t[g.n - 1]))))
          : "not recorded",
    ],
    [
      "Median solver on the site",
      (L) => (L.game.siteStats ? `${L.game.siteStats.medianGuessCount} guesses` : "not captured"),
    ],
  ];
  const head = c.all
    .map((L) => `<th class="n">${esc(L.game.title)}<br><small>${esc(L.game.playedOn)}</small></th>`)
    .join("");
  const rows = kpis
    .map(
      ([k, f]) =>
        `<tr><td>${k}</td>${c.all.map((L) => `<td class="n">${f(L)}</td>`).join("")}</tr>`,
    )
    .join("");
  const ids = [...new Set(c.all.flatMap((L) => L.game.players.map((p) => p.id)))];
  const people = ids
    .map((id) => {
      const cells = c.all
        .map((L) => {
          const s = playerStats(L).find((q) => q.player.id === id);
          return s
            ? `<td class="n">${s.guesses ? `${s.guesses} guesses · ${s.newWords} words` : "watched"}</td>`
            : `<td class="n faint">–</td>`;
        })
        .join("");
      const p = must(c.all.flatMap((L) => L.game.players).find((q) => q.id === id));
      return `<tr><td><span class="swatch" style="background:${pcolor(id)}"></span> ${p.emoji} ${esc(p.label)}</td>${cells}</tr>`;
    })
    .join("");
  el.innerHTML =
    section(
      "Same share of the article, different paths",
      "Share of hidden words opened after each guess, all games on one guess axis. The dot marks the last guess before the title. Where the curves bend is where the easy words ran out.",
      overlay(c.all),
    ) +
    section(
      "Side by side",
      "Every row is computed from the games' data files.",
      `<table class="tbl"><thead><tr><th></th>${head}</tr></thead><tbody>${rows}</tbody></table>`,
    ) +
    section(
      "The same people",
      "Player names are stable across games, so repeat players show up in each game they played. Riga's captured player (🍣) was in the room but did not guess.",
      `<table class="tbl"><thead><tr><th>player</th>${head}</tr></thead><tbody>${people}</tbody></table>`,
    );
  return {};
};
