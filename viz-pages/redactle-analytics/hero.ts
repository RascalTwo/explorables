// Hero card: fills hero.html's figure from the same data/*.json the page reads.
import { esc, need, must } from "@viz/kit";
import type { Loaded } from "./model.js";
import { load } from "./model.js";
import type { Article, Game, GameIndex } from "./types.js";
import { pcolor } from "./ui.js";

// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- our own data/*.json, shaped by types.ts and written by build-games.ts
const getJson = async <T>(url: string): Promise<T> => (await fetch(url)).json() as Promise<T>;
const index = await getJson<GameIndex>("./data/games.json");
const all: Loaded[] = await Promise.all(
  index.games.map(async (g) => {
    const game = await getJson<Game>(`./data/${g.file}`);
    return load(game, await getJson<Article>(`./data/${game.articleFile}`));
  }),
);

const guesses = all.reduce((s, L) => s + L.game.guesses.length, 0);
const players = new Set(all.flatMap((L) => L.game.players.map((p) => p.id))).size;
need("#chips").innerHTML = [`${all.length} games`, `${guesses} guesses`, `${players} players`]
  .map((c) => `<span class="chip"><span class="tk"></span>${c}</span>`)
  .join("");

// The lead paragraph of one article as the room left it: found words tinted by their finder.
const P = all.find((L) => L.game.id === "riga") ?? must(all[0]);
const N = P.game.guesses.length;
const lead = must(P.article.blocks.find((b) => b.tag === "p"));
need("#paraTitle").textContent = `${P.game.title}, at the solve`;
need("#para").innerHTML = lead.parts
  .map((p) => {
    if (typeof p === "string") return p.trim() ? `<span class="free">${esc(p.trim())}</span>` : "";
    if (p.player !== undefined && p.at <= N) {
      const c = pcolor(p.player);
      return `<span class="found" style="background:color-mix(in srgb, ${c} 55%, transparent);box-shadow:inset 0 -2px 0 ${c}">${esc(p.text)}</span>`;
    }
    return `<span class="bar" style="width:${Math.max(14, p.text.length * 7.6)}px"></span>`;
  })
  .join("");
// keep whole rows only, so the paragraph ends cleanly instead of on a sliced line
const para = need("#para");
for (const el of [...para.children].toReversed())
  if (el instanceof HTMLElement && el.offsetTop + el.offsetHeight > para.clientHeight) el.remove();

// Reveal curves: cumulative share of hidden words opened, against share of the game's guesses.
const W = 540;
const H = 150;
const pad = { l: 34, r: 182, t: 8, b: 20 };
const x = (f: number) => pad.l + f * (W - pad.l - pad.r);
const top = Math.ceil(10 * Math.max(...all.map((L) => must(L.cum.at(-1)) / L.denom)) + 0.001) / 10;
const y = (f: number) => H - pad.b - (f / top) * (H - pad.t - pad.b);
const GAME_COLORS = ["var(--c5)", "var(--c4)", "var(--c3)", "var(--c1)", "var(--c7)"];
let svg = [0, top / 2, top]
  .map(
    (f) =>
      `<line x1="${pad.l}" x2="${x(1)}" y1="${y(f)}" y2="${y(f)}" stroke="var(--border)" stroke-dasharray="${f ? "2 4" : ""}"/>` +
      `<text x="${pad.l - 6}" y="${y(f) + 4}" text-anchor="end" fill="var(--faint)">${Math.round(f * 100)}%</text>`,
  )
  .join("");
svg += `<text x="${pad.l}" y="${H - 4}" fill="var(--faint)">first guess</text><text x="${x(1)}" y="${H - 4}" text-anchor="end" fill="var(--faint)">solve</text>`;
// labels sit at each curve's end, nudged apart when two finish close together
const ends = all
  .map((L, i) => ({
    L,
    c: must(GAME_COLORS[i % GAME_COLORS.length]),
    yEnd: y(must(L.cum.at(-1)) / L.denom),
  }))
  .toSorted((a, b) => a.yEnd - b.yEnd);
let lastY = -Infinity;
for (const { L, c, yEnd } of ends) {
  const n = L.cum.length - 1;
  const d = L.cum.map(
    (v, k) => `${k ? "L" : "M"}${x(k / n).toFixed(1)},${y(v / L.denom).toFixed(1)}`,
  );
  const ly = Math.max(yEnd + 4, lastY + 14);
  lastY = ly;
  const pct = Math.round((100 * must(L.cum.at(-1))) / L.denom);
  svg +=
    `<path d="${d.join("")}" stroke="${c}" stroke-width="2.4" stroke-linejoin="round" data-viz-id="curve-${L.game.id}" data-label="${esc(L.game.title)} reveal curve"/>` +
    `<circle cx="${x(1)}" cy="${yEnd}" r="3.5" fill="${c}"/>` +
    `<text x="${x(1) + 8}" y="${ly}" fill="${c}">${esc(L.game.title)} ${pct}%</text>`;
}
need("#curves").innerHTML = svg;
