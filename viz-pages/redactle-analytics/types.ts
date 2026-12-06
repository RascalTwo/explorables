/** Shapes of the files in data/. The build script writes them; the page reads them. */
export type Player = {
  id: number;
  emoji: string;
  label: string;
  /** ms from game start; only for recorded-timing games */
  joinedMs?: number;
  leftMs?: number;
};
/** `t` is ms from game start, present only when the game's timing is recorded. */
export type Guess = { n: number; p: number; w: string; h: number; t?: number };
export type SiteStats = {
  playedCount: number;
  solvedCount: number;
  medianGuessCount: number;
  medianDurationSeconds: number;
  medianAccuracy: number;
  giveUpRate: number;
  usedHintRate: number;
  /** guesses-to-solve histogram of everyone who played this puzzle */
  histogram: { min: number; max: number; value: number }[];
  histogramOverflow: number;
};
/** The clairvoyant baseline: what a guesser who has read the article could do. */
export type Oracle = {
  /** greedy best order, each with the new words it would reveal */
  greedy: { w: string; gain: number }[];
  /** per recorded guess: the most new words any guess could have revealed at that moment */
  bestAvail: number[];
  /** a guesser who knows nothing about this article: the commonest words of another article, in order; new words per step */
  prior: number[];
  /** title of the article whose commonest words `prior` plays */
  priorFrom: string;
  /** the biggest single words in the article, and how the room fared on each */
  jackpots: {
    aliases: string[];
    gain: number;
    /** first guess that opened at least 80% of it */
    guessedAt: number | null;
    /** the closest guess when nobody got 80% */
    closest?: { n: number; w: string; got: number };
  }[];
};
export type Game = {
  id: string;
  title: string;
  playedOn: string;
  timing: { kind: "recorded" | "uniform"; durationMs: number; firstGuessMs?: number; note: string };
  players: Player[];
  guesses: Guess[];
  articleFile: string;
  /** words shown from the start (prepositions, articles…); lower-case */
  freeWords: string[];
  siteStats?: SiteStats;
  oracle?: Oracle;
  /** real but incomplete timing, e.g. event times that cannot be matched 1:1 to guesses */
  partial?: { label: string; timesMs: number[]; note: string };
  source: string[];
};
export type ArticleWord = { text: string; at: number; player?: number };
export type Article = {
  title: string;
  blocks: { tag: string; parts: (string | ArticleWord)[] }[];
};
export type GameIndex = { games: { id: string; title: string; file: string }[] };
