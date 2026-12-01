/** Tempo tab: the rhythm of the room, using the real timestamps (Riga only; the older game has none). */
import { esc, must } from "@viz/kit";
import type { Loaded } from "./model.js";
import { fmtClock, fmtSecs, median, playerStats, silences, spearman } from "./model.js";
import type { Ctx, TabFn } from "./ui.js";
import {
  card,
  legendOf,
  linear,
  markAttr,
  pcolor,
  placePlayheads,
  playheadLine,
  section,
  tipAttr,
  timeTicks,
  who,
} from "./ui.js";

const W = 1100;
const LOGMAX = Math.log10(900); // 15 min
const gapX = (pad: { l: number; r: number }) => linear(0, LOGMAX, pad.l, W - pad.r);
const gapTicks = [1, 5, 15, 60, 300, 900];
const gapLabel = (s: number) => (s < 60 ? `${s}s` : `${s / 60}m`);
const logSec = (ms: number) => Math.log10(Math.max(1, Math.min(900, ms / 1000)));

/** heartbeat bar width: the narrowest step that keeps a game to about 40 bars, at most a minute */
const beatStep = (dur: number): number =>
  [5_000, 10_000, 15_000, 30_000].find((s) => dur / s <= 40) ?? 60_000;
const stepLabel = (ms: number) => (ms === 60_000 ? "minute" : `${ms / 1000} seconds`);

const heartbeat = (L: Loaded, c: Ctx): string => {
  const dur = L.game.timing.durationMs;
  const step = beatStep(dur);
  const bins = Math.ceil(dur / step);
  const ids = L.game.players
    .filter((p) => L.game.guesses.some((g) => g.p === p.id))
    .map((p) => p.id);
  const counts = Array.from({ length: bins }, () => new Map<number, number>());
  for (const g of L.game.guesses) {
    const m = must(counts[Math.min(bins - 1, Math.floor(must(L.t[g.n]) / step))]);
    m.set(g.p, (m.get(g.p) ?? 0) + 1);
  }
  const maxTot = Math.max(...counts.map((m) => [...m.values()].reduce((a, b) => a + b, 0)));
  const pad = { l: 46, r: 16, t: 12, b: 26 };
  const H = 230;
  const x = linear(0, dur, pad.l, W - pad.r);
  const y = linear(0, maxTot, H - pad.b, pad.t);
  const bw = (x(step) - x(0)) * 0.82;
  const bars = counts
    .map((m, b) => {
      let base = 0;
      const total = [...m.values()].reduce((a, v) => a + v, 0);
      return ids
        .map((id) => {
          const n = m.get(id) ?? 0;
          if (!n) return "";
          const r = `<rect x="${x(b * step) + (x(step) - x(0)) * 0.09}" y="${y(base + n)}" width="${bw}" height="${y(base) - y(base + n)}" fill="${pcolor(id)}" fill-opacity=".8" ${tipAttr(
            `${fmtClock(b * step)}–${fmtClock((b + 1) * step)}: ${total} guess${total === 1 ? "" : "es"}\n${ids
              .filter((i) => m.get(i))
              .map((i) => `${who(L, i)}: ${m.get(i)}`)
              .join("\n")}`,
          )} ${markAttr(`beat-${b}-${id}`, `${who(L, id)} guesses from ${fmtClock(b * step)}`)}></rect>`;
          base += n;
          return r;
        })
        .join("");
    })
    .join("");
  const grid = niceInts(maxTot)
    .map(
      (v) =>
        `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" class="grid"></line><text x="${pad.l - 6}" y="${y(v) + 4}" text-anchor="end" class="tick">${v}</text>`,
    )
    .join("");
  const xt = timeTicks(dur)
    .map(
      (v) =>
        `<text x="${x(v)}" y="${H - 8}" text-anchor="middle" class="tick">${fmtClock(v)}</text>`,
    )
    .join("");
  const idle = L.game.timing.firstGuessMs ?? 0;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Guesses per ${stepLabel(step)}, stacked by player">
    <rect x="${pad.l}" y="${pad.t}" width="${x(idle) - pad.l}" height="${H - pad.t - pad.b}" class="idle"></rect>
    <text x="${pad.l + 8}" y="${pad.t + 16}" class="note">room open, nobody guessing yet</text>
    ${grid}${xt}${bars}${playheadLine("time", dur, pad.l, W - pad.r, pad.t, H - pad.b, c.ph)}</svg>`;
};
const niceInts = (max: number): number[] =>
  Array.from({ length: max + 1 }, (_, i) => i).filter((v) => max <= 6 || v % 2 === 0);

const thinkStrip = (L: Loaded): string => {
  const stats = playerStats(L).filter((s) => s.gaps.length >= 2);
  const pad = { l: 120, r: 16, t: 10, b: 26 };
  const rowH = 46;
  const H = pad.t + pad.b + stats.length * rowH;
  const x = gapX(pad);
  const grid = gapTicks
    .map(
      (s) =>
        `<line x1="${x(Math.log10(s))}" x2="${x(Math.log10(s))}" y1="${pad.t}" y2="${H - pad.b}" class="grid"></line><text x="${x(Math.log10(s))}" y="${H - 8}" text-anchor="middle" class="tick">${gapLabel(s)}</text>`,
    )
    .join("");
  const rows = stats
    .map((s, i) => {
      const cy = pad.t + i * rowH + rowH / 2;
      const med = median(s.gaps);
      const dots = s.gapBefore
        .map(([n, ms], j) => {
          const g = must(L.game.guesses[n - 1]);
          return `<circle cx="${x(logSec(ms)).toFixed(1)}" cy="${cy + ((j % 5) - 2) * 5}" r="4.5" fill="${g.h > 0 ? pcolor(s.player.id) : "none"}" stroke="${pcolor(s.player.id)}" stroke-width="1.3" fill-opacity=".85" data-seek="${n}" ${tipAttr(`#${n} “${g.w}” — ${g.h > 0 ? `${g.h} hits` : "miss"}\n${fmtSecs(ms)} since ${esc(s.player.label)}'s previous guess`)} ${markAttr(`pause-${n}`, `Pause before guess ${n}`)}></circle>`;
        })
        .join("");
      return `<text x="${pad.l - 10}" y="${cy + 5}" text-anchor="end" class="lane-label">${s.player.emoji} ${esc(s.player.label)}</text>
        <line x1="${pad.l}" x2="${W - pad.r}" y1="${cy}" y2="${cy}" class="lane"></line>${dots}
        <line x1="${x(logSec(med))}" x2="${x(logSec(med))}" y1="${cy - 17}" y2="${cy + 17}" stroke="var(--text)" stroke-width="2.5" ${tipAttr(`median pause ${fmtSecs(med)}`)}></line>
        <text x="${x(logSec(med)) + 5}" y="${cy - 19}" class="note">median ${fmtSecs(med)}</text>`;
    })
    .join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Pause before each guess, per player, log scale">${grid}${rows}</svg>`;
};

const payoff = (L: Loaded): { svg: string; summary: string } => {
  const pairs = playerStats(L).flatMap((s) =>
    s.gapBefore.map(([n, ms]) => ({ n, ms, p: s.player.id })),
  );
  const pad = { l: 46, r: 16, t: 12, b: 30 };
  const H = 260;
  const maxNew = Math.max(...pairs.map((q) => must(L.newWords[q.n])), 1);
  const x = gapX(pad);
  const y = linear(0, Math.sqrt(maxNew), H - pad.b, pad.t);
  const grid = gapTicks
    .map(
      (s) =>
        `<line x1="${x(Math.log10(s))}" x2="${x(Math.log10(s))}" y1="${pad.t}" y2="${H - pad.b}" class="grid"></line><text x="${x(Math.log10(s))}" y="${H - 10}" text-anchor="middle" class="tick">${gapLabel(s)}</text>`,
    )
    .join("");
  const yt = [0, 5, 20, 50, 100]
    .filter((v) => v <= maxNew)
    .map(
      (v) =>
        `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(Math.sqrt(v))}" y2="${y(Math.sqrt(v))}" class="grid"></line><text x="${pad.l - 6}" y="${y(Math.sqrt(v)) + 4}" text-anchor="end" class="tick">${v}</text>`,
    )
    .join("");
  const dots = pairs
    .map((q) => {
      const g = must(L.game.guesses[q.n - 1]);
      return `<circle cx="${x(logSec(q.ms)).toFixed(1)}" cy="${y(Math.sqrt(must(L.newWords[q.n]))).toFixed(1)}" r="5" fill="${pcolor(q.p)}" fill-opacity=".7" stroke="${pcolor(q.p)}" data-seek="${q.n}" ${tipAttr(`#${q.n} “${g.w}” — ${L.newWords[q.n]} new words after a ${fmtSecs(q.ms)} pause\n${who(L, q.p)}`)} ${markAttr(`payoff-${q.n}`, `Pause vs payoff, guess ${q.n}`)}></circle>`;
    })
    .join("");
  const scoring = pairs.filter((q) => must(L.game.guesses[q.n - 1]).h > 0).map((q) => q.ms);
  const missing = pairs.filter((q) => must(L.game.guesses[q.n - 1]).h === 0).map((q) => q.ms);
  const rho = spearman(
    pairs.map((q) => q.ms),
    pairs.map((q) => must(L.newWords[q.n])),
  );
  const summary = `Median pause before a <b>scoring</b> guess: <b>${fmtSecs(median(scoring))}</b> (n=${scoring.length}) · before a <b>miss</b>: <b>${fmtSecs(median(missing))}</b> (n=${missing.length}) · rank correlation between pause and words opened: <b>ρ = ${Number.isFinite(rho) ? rho.toFixed(2) : "n/a"}</b> over ${pairs.length} guesses. ${
    Math.abs(rho) < 0.2
      ? "That is close to no relationship: thinking longer did not visibly buy more words."
      : rho > 0
        ? "Longer pauses did tend to precede bigger finds."
        : "Longer pauses tended to precede <i>smaller</i> finds."
  }`;
  return {
    svg: `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Pause before a guess against new words it opened">${grid}${yt}${dots}</svg>`,
    summary,
  };
};

const partialPanel = (L: Loaded): string => {
  const p = L.game.partial;
  if (!p) return "";
  const dur = L.game.timing.durationMs;
  const pad = { l: 46, r: 16, t: 14, b: 26 };
  const H = 90;
  const x = linear(0, dur, pad.l, W - pad.r);
  const ticks = p.timesMs
    .map(
      (t) =>
        `<line x1="${x(t)}" x2="${x(t)}" y1="${pad.t}" y2="${H - pad.b}" stroke="${pcolor(95)}" stroke-width="1.5" ${tipAttr(`event at ${fmtClock(t)}`)}></line>`,
    )
    .join("");
  const xt = timeTicks(dur)
    .map(
      (v) =>
        `<text x="${x(v)}" y="${H - 8}" text-anchor="middle" class="tick">${fmtClock(v)}</text>`,
    )
    .join("");
  const gaps = p.timesMs.slice(1).map((t, i) => t - must(p.timesMs[i]));
  return section(
    p.label,
    `${esc(p.note)} Median gap between events: <b>${fmtSecs(median(gaps))}</b>; longest: <b>${fmtSecs(Math.max(...gaps))}</b>.`,
    `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Rug of Player 95's guess-event times">${xt}${ticks}</svg>`,
  );
};

export const tempo: TabFn = (el, c: Ctx) => {
  const { L } = c;
  if (L.game.timing.kind !== "recorded") {
    el.innerHTML =
      `<div class="notice"><b>No per-guess timing for “${esc(L.game.title)}”.</b> Only the total length (${fmtClock(L.game.timing.durationMs)}) was captured, so pauses, bursts and think-time cannot be measured here without inventing them. Switch to a game with recorded timing (Riga) to see this tab fully.</div>` +
      partialPanel(L);
    return {};
  }
  const sil = silences(L, 6);
  const { svg, summary } = payoff(L);
  const ps = playerStats(L).filter((s) => s.gaps.length);
  const fastest = must(ps.toSorted((a, b) => median(a.gaps) - median(b.gaps))[0]);
  const slowest = must(ps.toSorted((a, b) => median(b.gaps) - median(a.gaps))[0]);
  el.innerHTML =
    `<div class="cards">${card("Fastest typist", fmtSecs(median(fastest.gaps)), `${esc(who(L, fastest.player.id))} · median pause`, "card-fast")}${card("Slowest", fmtSecs(median(slowest.gaps)), `${esc(who(L, slowest.player.id))} · median pause`, "card-slow")}${card("Team pause", fmtSecs(median(L.game.guesses.slice(1).map((g) => must(L.t[g.n]) - must(L.t[g.n - 1])))), "median gap between any two guesses", "card-team")}${card("Silences > 1 min", String(sil.filter((s) => s.ms > 60_000).length), "of the 6 longest gaps", "card-sil")}</div>` +
    section(
      "Heartbeat",
      `Guesses per ${stepLabel(beatStep(L.game.timing.durationMs))}, stacked by player. Tall bars are bursts where several people pile in; the empty stretches are the room thinking.`,
      heartbeat(L, c) +
        legendOf(
          L,
          L.game.players.filter((p) => L.game.guesses.some((g) => g.p === p.id)).map((p) => p.id),
        ),
    ) +
    section(
      "Pause before each guess",
      "One row per player; every dot is the time since <i>that player's</i> previous guess on a log scale (1 s → 15 min). Filled = the guess scored; hollow = miss. The white bar is the player's median. Click a dot to jump there.",
      thinkStrip(L),
    ) +
    section(
      "Does thinking longer pay?",
      `x = pause before the guess (log), y = new words it opened (square-root scale). ${summary}`,
      svg,
    ) +
    section(
      "Longest silences",
      "The six biggest gaps between any two guesses in the room, and the guesses on either side.",
      `<table class="tbl"><thead><tr><th>gap</th><th>after</th><th>then</th><th></th></tr></thead><tbody>${sil
        .map(
          (s) =>
            `<tr><td class="n"><b>${fmtSecs(s.ms)}</b></td><td>“${esc(s.before.w)}” · ${esc(who(L, s.before.p))}</td><td>“${esc(s.after.w)}” · ${esc(who(L, s.after.p))}</td><td><button data-seek="${s.after.n}">jump to #${s.after.n}</button></td></tr>`,
        )
        .join("")}</tbody></table>`,
    );
  return { onPlayhead: (ph) => placePlayheads(el, ph) };
};
