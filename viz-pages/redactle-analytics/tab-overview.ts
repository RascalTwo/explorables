/** Overview tab: the headline numbers, who found the words, and what stands out. */
import { esc, must } from "@viz/kit";
import type { Loaded } from "./model.js";
import { fmtClock, fmtSecs, median, milestones, pct, playerStats, silences } from "./model.js";
import { stackedArea } from "./tab-timeline.js";
import type { Ctx, TabFn } from "./ui.js";
import { card, legendOf, markAttr, pcolor, placePlayheads, section, tipAttr, who } from "./ui.js";

/** longest run of consecutive guesses that opened nothing */
const driest = (L: Loaded): { from: number; to: number } | null => {
  let best: { from: number; to: number } | null = null;
  let start = 0;
  for (const g of L.game.guesses) {
    if (must(L.newWords[g.n]) > 0) start = 0;
    else {
      start ||= g.n;
      if (!best || g.n - start > best.to - best.from) best = { from: start, to: g.n };
    }
  }
  return best;
};

export const insights = (L: Loaded): string[] => {
  const { game } = L;
  const N = game.guesses.length;
  const rec = game.timing.kind === "recorded";
  const out: string[] = [];
  const ps = playerStats(L).filter((s) => s.guesses > 0);
  const lead = ps.toSorted((a, b) => b.newWords - a.newWords)[0];
  if (lead)
    out.push(
      `<b>${esc(who(L, lead.player.id))}</b> opened ${pct(lead.newWords / must(L.cum[N]))} of the revealed words with ${pct(lead.guesses / N)} of the guesses.`,
    );
  const watchers = game.players.filter((p) => !game.guesses.some((g) => g.p === p.id));
  for (const w of watchers)
    out.push(
      `<b>${esc(who(L, w.id))}</b> was in the room${w.joinedMs ? ` from ${fmtClock(w.joinedMs)}` : ""} but never guessed.`,
    );
  if (rec && game.timing.firstGuessMs)
    out.push(
      `The room was open for <b>${fmtClock(game.timing.firstGuessMs)}</b> before the first guess, then took <b>${fmtClock(game.timing.durationMs - game.timing.firstGuessMs)}</b> to solve.`,
    );
  const before = must(L.cum[N - 1]) / L.denom;
  out.push(
    `The article was only <b>${pct(before, 1)}</b> open when the title was named (guess ${N}); the other ${pct(1 - before, 1)} stayed masked until the solve.`,
  );
  const top = game.guesses.toSorted((a, b) => must(L.newWords[b.n]) - must(L.newWords[a.n]))[0];
  if (top)
    out.push(
      `Biggest find: <b>“${esc(top.w)}”</b> by ${esc(who(L, top.p))}, ${L.newWords[top.n]} words at guess ${top.n}${rec ? ` (${fmtClock(must(L.t[top.n]))})` : ""}.`,
    );
  const dry = driest(L);
  if (dry && dry.to - dry.from >= 2)
    out.push(
      `Longest cold streak: <b>${dry.to - dry.from + 1} guesses</b> in a row opened nothing (#${dry.from}–${dry.to}).`,
    );
  if (rec) {
    const s = silences(L, 1)[0];
    if (s)
      out.push(
        `Longest silence: <b>${fmtSecs(s.ms)}</b> between “${esc(s.before.w)}” and “${esc(s.after.w)}”.`,
      );
  }
  const near = L.classes.filter((c) => c === "near").length;
  const places = L.classes.filter((c) => c === "place").length;
  out.push(
    `<b>${places}</b> guesses probed place names (${pct(places / N)}) and <b>${near}</b> missed by a letter or two (rule-based, see Strategy).`,
  );
  return out;
};

export const overview: TabFn = (el, c: Ctx) => {
  const { L } = c;
  const { game } = L;
  const N = game.guesses.length;
  const rec = game.timing.kind === "recorded";
  const ps = playerStats(L);
  const scored = game.guesses.filter((g) => g.h > 0).length;
  const ms10 = must(milestones(L, [0.1])[0]);
  const sil = rec ? silences(L, 1)[0] : undefined;
  const active = rec
    ? game.timing.durationMs - (game.timing.firstGuessMs ?? 0)
    : game.timing.durationMs;
  const cards = [
    card(
      "Guesses",
      String(N),
      `${scored} scored · ${N - scored} missed (${pct((N - scored) / N)})`,
      "card-guesses",
    ),
    card(
      "Game length",
      fmtClock(game.timing.durationMs),
      rec
        ? `first guess at ${fmtClock(game.timing.firstGuessMs ?? 0)}`
        : "per-guess times not recorded",
      "card-length",
    ),
    card(
      "Words opened by guesses",
      pct(must(L.cum[N]) / L.denom, 1),
      `${L.cum[N]} of ${L.denom} hidden words · ${L.unguessed} never matched`,
      "card-open",
    ),
    card(
      "Pace",
      `${((N / active) * 60_000).toFixed(1)}<small>/min</small>`,
      rec ? "guesses per minute once guessing started" : "averaged over the whole game",
      "card-pace",
    ),
    card(
      "10% open at",
      ms10.k === null ? "never" : `guess ${ms10.k}`,
      ms10.t === null ? "" : rec ? fmtClock(ms10.t) : "of the hidden words",
      "card-10",
    ),
    card(
      "Longest silence",
      sil ? fmtSecs(sil.ms) : "n/a",
      sil ? `after “${esc(sil.before.w)}”` : "needs recorded times",
      "card-silence",
    ),
  ].join("");
  const totalNew = must(L.cum[N]);
  const bar = ps
    .filter((s) => s.newWords > 0)
    .toSorted((a, b) => b.newWords - a.newWords)
    .map(
      (s) =>
        `<div class="share" style="flex:${s.newWords};background:${pcolor(s.player.id)}" ${tipAttr(`${who(L, s.player.id)}\n${s.newWords} words opened (${pct(s.newWords / totalNew, 1)})\n${s.guesses} guesses`)} ${markAttr(`share-${s.player.id}`, `${who(L, s.player.id)} share of words opened`)}>${s.player.emoji} ${pct(s.newWords / totalNew)}</div>`,
    )
    .join("");
  const rows = ps
    .map((s) => {
      const gap = median(s.gaps);
      return `<tr><td>${esc(who(L, s.player.id))}</td><td class="n">${s.guesses}</td><td class="n">${s.guesses ? pct(s.scored / s.guesses) : "–"}</td><td class="n">${s.newWords}</td><td class="n">${s.guesses ? (s.newWords / s.guesses).toFixed(1) : "–"}</td><td class="n">${rec && Number.isFinite(gap) ? fmtSecs(gap) : "–"}</td></tr>`;
    })
    .join("");
  el.innerHTML =
    `<div class="cards">${cards}</div>` +
    section(
      "The shape of the game",
      "Share of the article's hidden words unmasked as guesses came in, stacked by player. The vertical line is the playhead: drag the scrubber at the top, press play, or click the chart.",
      stackedArea(L, rec ? "time" : "guess", c.ph, { h: 220, labels: false }) + legendOf(L),
    ) +
    `<div class="two">` +
    section(
      "Who found the words",
      "Bar width = share of all words opened by guesses. A player can score many hits yet open few new words if others already found the same ones.",
      `<div class="sharebar">${bar}</div>
       <table class="tbl"><thead><tr><th>player</th><th class="n">guesses</th><th class="n">scored</th><th class="n">words opened</th><th class="n">per guess</th><th class="n">median pause</th></tr></thead><tbody>${rows}</tbody></table>`,
    ) +
    section(
      "What the data says",
      "Computed from this game's files; nothing is hand-written.",
      `<ul class="find-list">${insights(L)
        .map((s) => `<li>${s}</li>`)
        .join("")}</ul>`,
    ) +
    `</div>`;
  return { onPlayhead: (ph) => placePlayheads(el, ph) };
};
