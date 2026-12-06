/** Efficiency tab: how quickly guesses opened the article, against a clairvoyant baseline and against everyone else. */
import { esc, must } from "@viz/kit";
import type { Loaded } from "./model.js";
import { fmtClock, fmtSecs, pct } from "./model.js";
import type { Ctx, TabFn } from "./ui.js";
import {
  card,
  legendOf,
  linear,
  markAttr,
  niceTicks,
  pcolor,
  placePlayheads,
  playheadLine,
  section,
  tipAttr,
  who,
} from "./ui.js";

const W = 1100;

/** cumulative share opened by the greedy baseline after k moves */
export const baselineCurve = (L: Loaded): number[] | null => {
  const o = L.game.oracle;
  if (!o) return null;
  const out = [0];
  for (const m of o.greedy) out.push(must(out.at(-1)) + m.gain / L.denom);
  return out;
};

/** cumulative share opened by the naive common-words guesser after k guesses */
export const priorCurve = (L: Loaded): number[] | null => {
  const o = L.game.oracle;
  if (!o) return null;
  const out = [0];
  for (const g of o.prior) out.push(must(out.at(-1)) + g / L.denom);
  return out;
};

const curve = (L: Loaded, c: Ctx): string => {
  const N = L.game.guesses.length;
  const base = baselineCurve(L);
  const prior = priorCurve(L);
  const pad = { l: 46, r: 16, t: 14, b: 28 };
  const H = 330;
  const top = Math.max(
    0.05,
    Math.ceil(Math.max(must(L.cum[N]) / L.denom, base?.[Math.min(N, base.length - 1)] ?? 0) * 20) /
      20,
  );
  const x = linear(0, N, pad.l, W - pad.r);
  const y = linear(0, top, H - pad.b, pad.t);
  const line = (vals: number[]) =>
    vals
      .slice(0, N + 1)
      .map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
      .join("");
  const actual = L.cum.map((v) => v / L.denom);
  const shade = base
    ? `<path d="${base
        .slice(0, N + 1)
        .map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
        .join("")}${actual
        .map((v, i) => [x(i), y(v)] as const)
        .toReversed()
        .map(([px, py]) => `L${px.toFixed(1)},${py.toFixed(1)}`)
        .join("")}Z" fill="var(--warn)" fill-opacity=".14"></path>`
    : "";
  const grid = Array.from({ length: Math.round(top / 0.05) + 1 }, (_, i) => i * 0.05)
    .filter((_, i, a) => a.length <= 6 || i % 2 === 0)
    .map(
      (v) =>
        `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" class="grid"></line><text x="${pad.l - 6}" y="${y(v) + 4}" text-anchor="end" class="tick">${pct(v)}</text>`,
    )
    .join("");
  const xt = niceTicks(N, 8)
    .map((v) => `<text x="${x(v)}" y="${H - 8}" text-anchor="middle" class="tick">${v}</text>`)
    .join("");
  const strips = L.game.guesses
    .map(
      (g) =>
        `<rect x="${(x(g.n) - (x(1) - x(0)) / 2).toFixed(1)}" y="${pad.t}" width="${(x(1) - x(0)).toFixed(1)}" height="${H - pad.t - pad.b}" fill="transparent" data-seek="${g.n}" ${tipAttr(`after guess ${g.n}: ${pct(must(actual[g.n]), 1)} open${base ? `\nclairvoyant after ${g.n} moves: ${pct(must(base[Math.min(g.n, base.length - 1)]), 1)}` : ""}${prior ? `\nnaive common words after ${g.n}: ${pct(must(prior[Math.min(g.n, prior.length - 1)]), 1)}` : ""}\n“${g.w}” +${L.newWords[g.n]} words`)}></rect>`,
    )
    .join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Share of the article opened after each guess, actual versus clairvoyant baseline">
    ${grid}${xt}${shade}
    ${base ? `<path d="${line(base)}" fill="none" stroke="var(--warn)" stroke-width="2" stroke-dasharray="6 4" ${markAttr("baseline-curve", "Clairvoyant baseline")}></path>` : ""}
    ${prior ? `<path d="${line(prior)}" fill="none" stroke="var(--good)" stroke-width="2.4" stroke-dasharray="2 4" ${markAttr("prior-curve", "Naive common-words guesser")}></path>` : ""}
    <path d="${line(actual)}" fill="none" stroke="var(--accent)" stroke-width="3" ${markAttr("actual-curve", "Actual reveal curve")}></path>
    ${playheadLine("guess", N, pad.l, W - pad.r, pad.t, H - pad.b, c.ph)}${strips}</svg>`;
};

const bars = (L: Loaded): string => {
  const N = L.game.guesses.length;
  const o = L.game.oracle;
  const pad = { l: 46, r: 16, t: 12, b: 28 };
  const H = 280;
  const maxV = Math.max(...L.newWords, ...(o?.bestAvail ?? [0]));
  const x = linear(0, N, pad.l, W - pad.r);
  const y = linear(0, Math.sqrt(maxV), H - pad.b, pad.t);
  const bw = Math.max(1.5, (x(1) - x(0)) * 0.78);
  const grid = [0, 5, 20, 50, 100, 200]
    .filter((v) => v <= maxV)
    .map(
      (v) =>
        `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(Math.sqrt(v))}" y2="${y(Math.sqrt(v))}" class="grid"></line><text x="${pad.l - 6}" y="${y(Math.sqrt(v)) + 4}" text-anchor="end" class="tick">${v}</text>`,
    )
    .join("");
  const xt = niceTicks(N, 8)
    .map((v) => `<text x="${x(v)}" y="${H - 8}" text-anchor="middle" class="tick">${v}</text>`)
    .join("");
  const rects = L.game.guesses
    .map((g) => {
      const nw = must(L.newWords[g.n]);
      const tip = `#${g.n} “${g.w}” · ${who(L, g.p)}\n${nw} new words${o ? ` · best available then: ${o.bestAvail[g.n - 1]}` : ""}\n${g.h} hits`;
      return `<rect x="${(x(g.n) - bw / 2).toFixed(1)}" y="${y(Math.sqrt(nw)).toFixed(1)}" width="${bw.toFixed(1)}" height="${(y(0) - y(Math.sqrt(nw))).toFixed(1)}" fill="${pcolor(g.p)}" fill-opacity=".85" data-seek="${g.n}" ${tipAttr(tip)} ${markAttr(`eff-${g.n}`, `Guess ${g.n}: ${g.w}`)}></rect><rect x="${(x(g.n) - bw / 2).toFixed(1)}" y="${y(0) - 3}" width="${bw.toFixed(1)}" height="3" fill="${nw === 0 ? "var(--danger)" : "none"}"></rect>`;
    })
    .join("");
  const ceiling = o
    ? `<path d="${o.bestAvail.map((v, i) => `${i ? "L" : "M"}${x(i + 1).toFixed(1)},${y(Math.sqrt(v)).toFixed(1)}`).join("")}" fill="none" stroke="var(--warn)" stroke-width="2" stroke-dasharray="6 4" ${markAttr("ceiling", "Best available find at each step")}></path>`
    : "";
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="New words opened by each guess, against the best find available then">${grid}${xt}${rects}${ceiling}</svg>`;
};

const histogram = (L: Loaded): string => {
  const s = L.game.siteStats;
  if (!s)
    return `<div class="notice">No site-wide statistics were captured for “${esc(L.game.title)}”.</div>`;
  const N = L.game.guesses.length;
  const pad = { l: 46, r: 16, t: 24, b: 28 };
  const H = 240;
  const maxX = 203;
  const x = linear(0, maxX, pad.l, W - pad.r);
  const maxV = Math.max(...s.histogram.map((b) => b.value));
  const y = linear(0, Math.sqrt(maxV), H - pad.b, pad.t);
  const rects = s.histogram
    .map(
      (b) =>
        `<rect x="${x(Math.max(0, b.min)).toFixed(1)}" y="${y(Math.sqrt(b.value)).toFixed(1)}" width="${Math.max(1, x(b.max) - x(b.min) - 1).toFixed(1)}" height="${(y(0) - y(Math.sqrt(b.value))).toFixed(1)}" fill="var(--muted)" fill-opacity=".55" ${tipAttr(`${b.min}–${b.max - 1} guesses: ${b.value} players`)} ${markAttr(`site-${b.min}`, `Players using ${b.min}–${b.max - 1} guesses`)}></rect>`,
    )
    .join("");
  const mark = (v: number, label: string, color: string, dy: number) =>
    `<line x1="${x(v)}" x2="${x(v)}" y1="${pad.t - 6}" y2="${H - pad.b}" stroke="${color}" stroke-width="2.5"></line><text x="${x(v) + 6}" y="${pad.t + dy}" class="note" fill="${color}">${label}</text>`;
  const xt = niceTicks(maxX, 8)
    .map((v) => `<text x="${x(v)}" y="${H - 8}" text-anchor="middle" class="tick">${v}</text>`)
    .join("");
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="How many guesses everyone who played this puzzle used">${xt}${rects}${mark(s.medianGuessCount, `median solver: ${s.medianGuessCount}`, "var(--good)", 4)}${mark(Math.min(N, maxX), `this room: ${N}`, "var(--accent)", 22)}</svg>`;
};

const jackpots = (L: Loaded): string => {
  const o = L.game.oracle;
  if (!o) return "";
  const rec = L.game.timing.kind === "recorded";
  const rows = o.jackpots
    .map((j) => {
      const when = j.guessedAt === null ? null : L.game.guesses[j.guessedAt - 1];
      const status = when
        ? `guessed at #${j.guessedAt}${rec ? ` (${fmtClock(must(L.t[when.n]))})` : ""} by ${esc(who(L, when.p))} — “${esc(when.w)}”`
        : j.closest
          ? `<b>never</b> — closest was “${esc(j.closest.w)}” (#${j.closest.n}), which opened only ${j.closest.got} of ${j.gain}`
          : "<b>never tried</b>";
      return `<tr ${when ? `data-seek="${when.n}" class="clickable"` : ""}><td><b>${j.aliases.map(esc).join(" / ")}</b></td><td class="n">${j.gain}</td><td>${status}</td></tr>`;
    })
    .join("");
  return `<table class="tbl"><thead><tr><th>word (and its forms)</th><th class="n">words it opens</th><th>what happened</th></tr></thead><tbody>${rows}</tbody></table>`;
};

export const efficiencyTab: TabFn = (el, c: Ctx) => {
  const { L } = c;
  const { game } = L;
  const N = game.guesses.length;
  const base = baselineCurve(L);
  const prior = priorCurve(L);
  const zero = game.guesses.filter((g) => L.newWords[g.n] === 0);
  const guessers = game.players.filter((p) => game.guesses.some((g) => g.p === p.id));
  const s = game.siteStats;
  const beforeTitle = must(L.cum[N - 1]) / L.denom;
  const ms = [0.05, 0.1, 0.15]
    .map((f) => {
      const a = L.cum.findIndex((v, i) => i < N && v / L.denom >= f);
      const p = prior ? prior.findIndex((v) => v >= f) : -1;
      const b = base ? base.findIndex((v) => v >= f) : -1;
      return `<tr><td>${pct(f)} open</td><td class="n">${a < 0 ? "not before the title" : `guess ${a}`}</td><td class="n">${p < 0 ? "–" : `guess ${p}`}</td><td class="n">${b < 0 ? "–" : `move ${b}`}</td></tr>`;
    })
    .join("");
  el.innerHTML =
    `<div class="cards">${card("Wasted guesses", String(zero.length), `${pct(zero.length / N)} opened no new words`, "card-wasted")}${card("Room, before the title", pct(beforeTitle, 1), `after ${N - 1} guesses`, "card-room")}${
      prior
        ? card(
            "Naive guesser",
            pct(must(prior[Math.min(N - 1, prior.length - 1)]), 1),
            `same ${N - 1} guesses: commonest words of another article`,
            "card-naive",
          )
        : ""
    }${s ? card("Per head", String(Math.round(N / guessers.length)), `guesses per guesser · median solo solver ${s.medianGuessCount}`, "card-head") : ""}</div>` +
    section(
      "The room against three baselines",
      `Solid blue = share of hidden words opened after each guess. ${
        base
          ? `Dotted green = a <b>naive guesser</b> who knows nothing about this article and just plays the commonest words of a different article (${esc(must(game.oracle).priorFrom)}), in order. Dashed amber = a <b>clairvoyant</b> who has read it and greedily plays the word that opens most new words each move, never naming the title (that would win in one move): a ceiling, not a fair opponent.`
          : "No baseline for this game: it needs the lemma tables from the game page, which were not captured."
      }`,
      `${curve(L, c)}${base ? `<div class="legend"><span class="legend-item"><span class="swatch line" style="background:var(--accent)"></span>this room</span><span class="legend-item"><span class="swatch line" style="background:var(--good)"></span>naive common-words guesser</span><span class="legend-item"><span class="swatch line" style="background:var(--warn)"></span>clairvoyant ceiling</span></div><table class="tbl small"><thead><tr><th>milestone</th><th class="n">room</th><th class="n">naive</th><th class="n">clairvoyant</th></tr></thead><tbody>${ms}</tbody></table>` : ""}`,
    ) +
    (base
      ? section(
          "The biggest words in the article",
          "The twelve words that would open the most hidden words if guessed (a word and the forms it matches count together). “Never” means no guess opened even 80% of it.",
          jackpots(L),
        )
      : "") +
    section(
      "Each guess against the best available",
      `Bars = new words opened by each guess (square-root height, player colour). ${hasBaseline(L) ? "Dashed line = the most new words <i>any</i> guess could have opened at that moment; it stays high because the biggest words sat unguessed for a long time (table above). A red base marks a guess that opened nothing." : "A red base marks a guess that opened nothing."}`,
      bars(L) +
        legendOf(
          L,
          guessers.map((p) => p.id),
        ),
    ) +
    section(
      "Against everyone who played this puzzle",
      s
        ? `Site statistics for the same puzzle: ${s.playedCount} played, ${s.solvedCount} solved, median ${s.medianGuessCount} guesses and ${fmtSecs(s.medianDurationSeconds * 1000)}. This room used <b>${N}</b> guesses in <b>${fmtClock(game.timing.durationMs)}</b> (${fmtClock(game.timing.durationMs - (game.timing.firstGuessMs ?? 0))} from the first guess) with ${guessers.length} guessers, about <b>${Math.round(N / guessers.length)} each</b>. Histogram bins are as the stats API returns them (2 guesses wide); the site does not say whether non-solvers are included.`
        : "This game's capture did not include site statistics.",
      histogram(L),
    );
  return { onPlayhead: (ph) => placePlayheads(el, ph) };
};
const hasBaseline = (L: Loaded) => L.game.oracle !== undefined;
