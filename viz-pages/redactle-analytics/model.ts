/** Everything the page computes from a game's data files. Pure: no DOM. */
import type { Article, ArticleWord, Game, Guess, Player } from "./types.js";
import { must } from "@viz/kit";

export type GuessClass = "number" | "place" | "near" | "word" | "miss";
export const CLASS_LABEL: Record<GuessClass, string> = {
  number: "number / ordinal",
  place: "place name",
  near: "near-miss (≤2 letters off an article word)",
  word: "scored word",
  miss: "miss",
};

export type Loaded = {
  game: Game;
  article: Article;
  /** every hidden-at-start article word, in reading order */
  words: ArticleWord[];
  /** new[n] = words first revealed by guess n (n = 1…N); new[0] unused */
  newWords: number[];
  /** cumulative new words after k guesses, k = 0…N */
  cum: number[];
  /** cumulative new words per player id after k guesses */
  cumBy: Map<number, number[]>;
  denom: number;
  /** words still hidden when the game ended (never matched by any guess) */
  unguessed: number;
  /** t[n]: ms of guess n (n = 0 is 0) */
  t: number[];
  classes: GuessClass[];
  nearMiss: Map<number, string>;
};

const PLACES = new Set(
  `europe asia africa america americas oceania antarctica australia canada mexico brazil argentina chile peru colombia usa us china japan india korea iran iraq israel turkey egypt syria
russia ukraine belarus poland lithuania latvia estonia finland sweden norway denmark iceland ireland england britain scotland wales uk germany france spain portugal italy austria switzerland
belgium netherlands luxembourg czechia slovakia hungary romania bulgaria serbia croatia slovenia bosnia albania greece cyprus malta kosovo montenegro macedonia moldova georgia armenia azerbaijan
kazakhstan baltic baltics balkan balkans scandinavia nordic soviet prussia
berlin rome paris london moscow warsaw kyiv kiev oslo stockholm helsinki tallinn vilnius copenhagen vienna prague budapest bonn cologne munich hamburg madrid lisbon brussels amsterdam graz
bucharest sofia belgrade zagreb athens dublin edinburgh minsk petersburg riga daugava`.split(
    /\s+/u,
  ),
);

export const median = (xs: number[]): number => {
  if (xs.length === 0) return Number.NaN;
  const s = xs.toSorted((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? must(s[m]) : (must(s[m - 1]) + must(s[m])) / 2;
};

/** Optimal-string-alignment distance (Levenshtein plus adjacent swaps), giving up above `max`. */
export const editDistance = (a: string, b: string, max = 2): number => {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [
    i,
    ...Array.from({ length: b.length }, () => 0),
  ]);
  for (let j = 1; j <= b.length; j++) must(d[0])[j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      must(d[i])[j] = Math.min(
        must(must(d[i - 1])[j]) + 1,
        must(must(d[i])[j - 1]) + 1,
        must(must(d[i - 1])[j - 1]) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        must(d[i])[j] = Math.min(must(must(d[i])[j]), must(must(d[i - 2])[j - 2]) + 1);
    }
  return Math.min(must(must(d[a.length])[b.length]), max + 1);
};

const isNumberish = (w: string) => /^\d+(st|nd|rd|th)?$/u.test(w);
const fold = (s: string) => s.normalize("NFD").replaceAll(/\p{M}/gu, "").toLowerCase();

export const load = (game: Game, article: Article): Loaded => {
  const N = game.guesses.length;
  const words: ArticleWord[] = [];
  const lexicon = new Set(game.freeWords.map(fold));
  for (const b of article.blocks)
    for (const p of b.parts)
      if (typeof p !== "string") {
        words.push(p);
        lexicon.add(fold(p.text));
      }
  const newWords = Array.from({ length: N + 1 }, () => 0);
  let unguessed = 0;
  for (const w of words) if (w.at >= 1 && w.at <= N) newWords[w.at] = must(newWords[w.at]) + 1;
  for (const w of words) if (w.at > N) unguessed++;
  const cum = [0];
  const cumBy = new Map<number, number[]>(game.players.map((p) => [p.id, [0]]));
  game.guesses.forEach((g, i) => {
    cum.push(must(cum[i]) + must(newWords[g.n]));
    for (const [id, arr] of cumBy) arr.push(must(arr[i]) + (id === g.p ? must(newWords[g.n]) : 0));
  });
  const t = [
    0,
    ...game.guesses.map((g) =>
      game.timing.kind === "recorded" ? must(g.t) : (g.n / N) * game.timing.durationMs,
    ),
  ];
  const nearMiss = new Map<number, string>();
  const classes = game.guesses.map((g): GuessClass => {
    const w = fold(g.w);
    if (isNumberish(w)) return "number";
    if (PLACES.has(w)) return "place";
    // Short words sit within one edit of too many others, so the bar rises with length; sharing the
    // first three letters keeps look-alike strangers (border/order, winter/winner) out.
    if (g.h === 0 && w.length >= 5) {
      const cap = w.length >= 7 ? 2 : 1;
      let best = "";
      let bd = cap + 1;
      for (const l of lexicon) {
        const d = l === w ? 0 : editDistance(w, l, cap);
        if (d > 0 && d < bd && l.length >= 5 && l.slice(0, 3) === w.slice(0, 3)) {
          bd = d;
          best = l;
        }
      }
      if (best) {
        nearMiss.set(g.n, best);
        return "near";
      }
    }
    return g.h > 0 ? "word" : "miss";
  });
  return {
    game,
    article,
    words,
    newWords,
    cum,
    cumBy,
    denom: words.length,
    unguessed,
    t,
    classes,
    nearMiss,
  };
};

/** number of guesses made by time T (ms) */
export const guessesAt = (L: Loaded, T: number): number => {
  let k = 0;
  while (k < L.game.guesses.length && must(L.t[k + 1]) <= T) k++;
  return k;
};

export type PlayerStat = {
  player: Player;
  guesses: number;
  scored: number;
  hits: number;
  newWords: number;
  /** gaps (ms) between this player's consecutive guesses; empty when timing is not recorded */
  gaps: number[];
  /** [guess n, gap ms before it] */
  gapBefore: [number, number][];
};

export const playerStats = (L: Loaded): PlayerStat[] =>
  L.game.players.map((player) => {
    const mine = L.game.guesses.filter((g) => g.p === player.id);
    const gapBefore: [number, number][] =
      L.game.timing.kind === "recorded"
        ? mine.slice(1).map((g, i) => [g.n, must(g.t) - must(must(mine[i]).t)])
        : [];
    return {
      player,
      guesses: mine.length,
      scored: mine.filter((g) => g.h > 0).length,
      hits: mine.reduce((s, g) => s + g.h, 0),
      newWords: mine.reduce((s, g) => s + must(L.newWords[g.n]), 0),
      gaps: gapBefore.map(([, d]) => d),
      gapBefore,
    };
  });

export const milestones = (
  L: Loaded,
  fractions = [0.05, 0.1, 0.25, 0.5, 0.75],
): { f: number; k: number | null; t: number | null }[] =>
  fractions.map((f) => {
    const k = L.cum.findIndex((c) => c / L.denom >= f);
    return { f, k: k < 0 ? null : k, t: k < 0 ? null : must(L.t[k]) };
  });

/** biggest team-wide silences: gap between consecutive guesses of anyone */
export const silences = (L: Loaded, top = 5): { before: Guess; after: Guess; ms: number }[] =>
  L.game.guesses
    .slice(1)
    .map((g, i): { before: Guess; after: Guess; ms: number } => ({
      before: must(L.game.guesses[i]),
      after: g,
      ms: must(L.t[g.n]) - must(L.t[g.n - 1]),
    }))
    .toSorted((a, b) => b.ms - a.ms)
    .slice(0, top);

export const fmtClock = (ms: number): string => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
export const fmtSecs = (ms: number): string =>
  ms < 90_000 ? `${Math.round(ms / 1000)}s` : fmtClock(ms);
export const pct = (x: number, d = 0): string => `${(x * 100).toFixed(d)}%`;

const ranks = (xs: number[]): number[] => {
  const idx = xs.map((v, i) => [v, i] as const).toSorted((a, b) => a[0] - b[0]);
  const r = Array.from({ length: xs.length }, () => 0);
  for (let i = 0; i < idx.length;) {
    let j = i;
    while (j + 1 < idx.length && must(idx[j + 1])[0] === must(idx[i])[0]) j++;
    for (let k = i; k <= j; k++) r[must(idx[k])[1]] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return r;
};
/** Spearman rank correlation (−1…1); NaN when either side is constant. */
export const spearman = (xs: number[], ys: number[]): number => {
  const a = ranks(xs);
  const b = ranks(ys);
  const n = xs.length;
  const ma = a.reduce((s, v) => s + v, 0) / n;
  const mb = b.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i++) {
    num += (must(a[i]) - ma) * (must(b[i]) - mb);
    da += (must(a[i]) - ma) ** 2;
    db += (must(b[i]) - mb) ** 2;
  }
  return da && db ? num / Math.sqrt(da * db) : Number.NaN;
};
