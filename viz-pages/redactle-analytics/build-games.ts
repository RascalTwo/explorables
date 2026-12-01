/* oxlint-disable typescript/no-explicit-any, typescript/no-unsafe-assignment, typescript/no-unsafe-call, typescript/no-unsafe-member-access, typescript/no-unsafe-type-assertion, typescript/strict-void-return, eslint/require-unicode-regexp, eslint/require-await, eslint/no-await-in-loop, oxc/no-map-spread, unicorn/new-for-builtins, unicorn/no-array-sort, unicorn/no-new-array -- ingest script for untrusted HARs: JSON in, typed JSON out; the output is validated by the hit-count checks below rather than by types */
/** Build data/*.json from source/games.json and the files it names.
 *  Run: node build-games.ts [har-dir]   (default ~/.agents/state/redactle/hars)
 *
 *  One entry per game in source/games.json: id, title, room URL, the HAR files for it (kept
 *  OUTSIDE the repo, in har-dir: they carry analytics ids), the game whose commonest words the
 *  naive baseline plays (priorFrom), and free-text notes. Everything else is found, not configured:
 *  - guesses + timestamps: the room WebSocket 'guesses' messages in any of the game's HARs
 *  - authors: the socket's 'player' messages; for players it does not name (a capture that rejoined
 *    after the game), source/<id>.page.json — the solved room page's guess list, in page order
 *  - no socket guesses at all: source/<id>.page.json is the whole record (durationMs, playedOn, and
 *    optionally partial timing); the game's timing is then 'uniform'
 *  - article + lemma tables: a puzzle-bundle response in the HARs, else source/<id>.bundle.json
 *  - win time and site stats: the session-sync win_game event and the stats API response
 *  - source/<id>.article.json, when present, is a solved article observed in the browser; every
 *    word's reveal time is checked against it
 *  Every recorded hit count must be reproduced by the matching rule, or the build throws.
 *  The HARs are untrusted input: they are only ever JSON.parse'd, never executed. */
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import type {
  Article,
  ArticleWord,
  Game,
  GameIndex,
  Guess,
  Oracle,
  Player,
  SiteStats,
} from "./types.js";
import { must } from "@viz/kit";

const here = import.meta.dirname;
const srcDir = `${here}/source`;
const harDir = process.argv[2] ?? `${homedir()}/.agents/state/redactle/hars`;
const exists = async (path: string) =>
  access(path).then(
    () => true,
    () => false,
  );
const readJson = async <T>(path: string) => JSON.parse(await readFile(path, "utf8")) as T;

type Manifest = {
  /** a solved article (in source/) whose always-shown words define the free words */
  freeWordsFrom: string;
  games: {
    id: string;
    title: string;
    room: string;
    hars: string[];
    priorFrom: string;
    notes: string[];
  }[];
};
const manifest = await readJson<Manifest>(`${srcDir}/games.json`);

// ───────── shared matching (reverse-engineered, verified against every recorded hit count)
const fold = (s: string) => s.normalize("NFD").replaceAll(/\p{M}/gu, "").toLowerCase();
const tokenRe = /[\p{L}\p{N}]+/gu;
// The game's lemma tables are case-sensitive: "Marxists" → "Marxist" never matches a lowercase guess "marxist".
const table = (rows: [string, string[]][]) => {
  const t = new Map<string, Set<string>>();
  for (const [w, ls] of rows) {
    const s = t.get(w) ?? new Set<string>();
    for (const l of ls) s.add(l);
    t.set(w, s);
  }
  return t;
};
/** index key of a lemma: lower-case ones fold like words do; capitalised ones stay as they are */
const lemmaKey = (l: string) => (l === l.toLowerCase() ? fold(l) : l);
/** a word's lemmas: its exact spelling first, else its folded lower-case form */
const lemmasOf = (t: Map<string, Set<string>>, raw: string) =>
  [...(t.get(raw) ?? t.get(fold(raw)) ?? none)].map(lemmaKey);
const none = new Set<string>();

type HarEntry = {
  startedDateTime: string;
  request: { url: string; method: string; postData?: { text?: string } };
  response: { content: { text?: string } };
  _webSocketMessages?: { type: string; data: string }[];
};
// newer bundles may omit llmLemmas
type Bundle = {
  wikiDataId: number;
  article: string;
  lemmas: [string, string[]][];
  llmLemmas?: [string, string[]][];
};

/** words the game shows from the start — observed in a solved article */
const free = new Set<string>();
for (const b of (await readJson<Article>(`${srcDir}/${manifest.freeWordsFrom}`)).blocks)
  for (const p of b.parts)
    if (typeof p === "string") for (const t of p.match(tokenRe) ?? []) free.add(t);

const decode = (s: string) =>
  s.replaceAll(/&(#x[\da-f]+|#\d+|nbsp|amp|lt|gt|quot|apos);/gi, (_, e: string) =>
    e[0] === "#"
      ? String.fromCodePoint(
          must(e[1]).toLowerCase() === "x" ? Number.parseInt(e.slice(2), 16) : Number(e.slice(1)),
        )
      : must(
          (
            { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" } as Record<
              string,
              string
            >
          )[e.toLowerCase()],
        ),
  );
const blockTags = new Set(["h1", "h2", "h3", "p", "li", "dd", "dt"]);

/** One game's article + lemma tables → which tokens any guess opens. */
const engine = (bundle: Bundle) => {
  const base = table(bundle.lemmas);
  const llm = table(bundle.llmLemmas ?? []);
  // article HTML → blocks of text
  const rawBlocks: { tag: string; text: string }[] = [];
  let cur: { tag: string; text: string } | null = null;
  for (const m of bundle.article.matchAll(/<(\/?)(\w+)[^>]*>|([^<]+)/g)) {
    if (m[3] !== undefined) {
      const txt = decode(m[3]);
      if (!txt.trim()) continue;
      if (!cur) rawBlocks.push((cur = { tag: "p", text: "" }));
      // an element boundary splits a word for the game ("km<sup>2</sup>" is km + 2): mark it with an invisible separator
      if (/[\p{L}\p{N}]$/u.test(cur.text) && /^[\p{L}\p{N}]/u.test(txt)) cur.text += "⁣";
      cur.text += txt;
    } else if (blockTags.has(must(m[2]))) {
      if (m[1] === "/") cur = null;
      else rawBlocks.push((cur = { tag: must(m[2]), text: "" }));
    }
  }
  const blocksText = rawBlocks.filter((b) => b.text.trim());
  type Tok = { b: number; start: number; end: number; raw: string; key: string };
  const toks: Tok[] = [];
  blocksText.forEach((b, bi) => {
    for (const m of b.text.matchAll(tokenRe))
      toks.push({ b: bi, start: m.index, end: m.index + m[0].length, raw: m[0], key: fold(m[0]) });
  });
  const tokKeys = toks.map(
    (t) => new Set([t.key, ...lemmasOf(llm, t.raw), ...lemmasOf(base, t.raw)]),
  );
  const index = new Map<string, number[]>();
  tokKeys.forEach((ks, i) =>
    ks.forEach((k) => (index.get(k) ?? must(index.set(k, []).get(k))).push(i)),
  );
  const guessKeys = (w: string) => new Set([fold(w), ...lemmasOf(llm, w), ...lemmasOf(base, w)]);
  const hitSet = (w: string) => new Set([...guessKeys(w)].flatMap((k) => index.get(k) ?? []));
  const isFree = (i: number) => free.has(must(toks[i]).raw);
  // every word a guesser could play, minus anything that touches the title (naming it wins outright)
  const candidates = new Map<string, Set<number>>();
  for (const ks of tokKeys)
    for (const k of new Set([...ks].map(fold)))
      if (!candidates.has(k)) candidates.set(k, hitSet(k));
  for (const [k, hits] of candidates)
    if ([...hits].some((i) => must(toks[i]).b === 0)) candidates.delete(k);
  return { blocksText, toks, hitSet, isFree, candidates };
};
type Engine = ReturnType<typeof engine>;

/** reveal order: each word belongs to the earliest guess that matches it. Throws if any recorded hit count disagrees. */
const revealOrder = (e: Engine, guesses: Guess[]) => {
  const at = new Array<number>(e.toks.length).fill(guesses.length + 1);
  const mismatches: string[] = [];
  for (const g of guesses) {
    const hits = e.hitSet(g.w);
    if (hits.size !== g.h) mismatches.push(`${g.w}: recorded ${g.h}, recomputed ${hits.size}`);
    for (const i of hits) if (must(at[i]) > g.n && !e.isFree(i)) at[i] = g.n;
  }
  if (mismatches.length > 0)
    throw Error("hit counts disagree with the matching rule:\n" + mismatches.join("\n"));
  return at;
};

/** a solved article in the replay's format: hidden words carry the guess that opened them */
const articleOf = (e: Engine, title: string, guesses: Guess[]): Article => {
  const order = revealOrder(e, guesses);
  const byN = new Map(guesses.map((g) => [g.n, g] as const));
  const art: Article = { title, blocks: [] };
  let ti = 0;
  e.blocksText.forEach((b, bi) => {
    const parts: (string | ArticleWord)[] = [];
    let pos = 0;
    while (ti < e.toks.length && must(e.toks[ti]).b === bi) {
      const t = must(e.toks[ti]);
      if (t.start > pos) parts.push(b.text.slice(pos, t.start).replaceAll("⁣", ""));
      if (e.isFree(ti)) parts.push(t.raw);
      else
        parts.push({
          text: t.raw,
          at: must(order[ti]),
          ...(must(order[ti]) <= guesses.length
            ? { player: must(byN.get(must(order[ti]))).p }
            : {}),
        });
      pos = t.end;
      ti++;
    }
    if (pos < b.text.length) parts.push(b.text.slice(pos).replaceAll("⁣", ""));
    art.blocks.push({ tag: b.tag, parts });
  });
  return art;
};

/** the other article's commonest words, most frequent first: a guesser with no knowledge of this one */
const commonWords = (article: Article) => {
  const freq = new Map<string, number>();
  for (const b of article.blocks)
    for (const p of b.parts)
      if (typeof p !== "string") freq.set(fold(p.text), (freq.get(fold(p.text)) ?? 0) + 1);
  return [...freq]
    .filter(([w]) => !free.has(w))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 400)
    .map(([w]) => w);
};

/** the clairvoyant + naive baselines and the jackpots table for one game */
const baselines = (
  e: Engine,
  guesses: Guess[],
  priorWords: string[],
  priorFrom: string,
): Oracle => {
  const { toks, hitSet, isFree, candidates } = e;
  const gain = (hits: Set<number>, revealed: Uint8Array) => {
    let g = 0;
    for (const i of hits) if (!revealed[i] && !isFree(i)) g++;
    return g;
  };
  const bestMove = (revealed: Uint8Array) => {
    let best = { w: "", g: 0 };
    for (const [w, hits] of candidates) {
      const g = gain(hits, revealed);
      if (g > best.g) best = { w, g };
    }
    return best;
  };
  const sim = new Uint8Array(toks.length);
  const bestAvail = guesses.map((g) => {
    const b = bestMove(sim).g;
    for (const i of hitSet(g.w)) sim[i] = 1;
    return b;
  });
  const oracle: Oracle = { greedy: [], bestAvail, prior: [], priorFrom, jackpots: [] };
  {
    const rev = new Uint8Array(toks.length);
    const total = toks.filter((_, i) => !isFree(i)).length;
    let done = 0;
    const reachable = total - toks.filter((t, i) => t.b === 0 && !isFree(i)).length;
    while (done < reachable && oracle.greedy.length < 600) {
      const m = bestMove(rev);
      if (!m.g) break;
      for (const i of must(candidates.get(m.w))) rev[i] = 1;
      done += m.g;
      oracle.greedy.push({ w: m.w, gain: m.g });
    }
  }
  {
    const rev = new Uint8Array(toks.length);
    for (const w of priorWords) {
      let g = 0;
      for (const i of hitSet(w))
        if (!rev[i] && !isFree(i) && must(toks[i]).b !== 0) {
          rev[i] = 1;
          g++;
        }
      oracle.prior.push(g);
    }
  }
  // the biggest words in the article, and how close anyone came to them
  const seen = new Map<string, { aliases: string[]; hits: number[] }>();
  for (const [w, hits] of candidates) {
    const idx = [...hits].filter((i) => !isFree(i)).sort((a, b) => a - b);
    const sig = idx.join(",");
    (seen.get(sig) ?? must(seen.set(sig, { aliases: [], hits: idx }).get(sig))).aliases.push(w);
  }
  const top = [...seen.values()].sort((a, b) => b.hits.length - a.hits.length).slice(0, 12);
  oracle.jackpots = top.map(({ aliases, hits }) => {
    const target = new Set(hits);
    let guessedAt: number | null = null;
    let closest: { n: number; w: string; got: number } | undefined;
    for (const g of guesses) {
      const got = [...hitSet(g.w)].filter((i) => target.has(i)).length;
      if (got >= 0.8 * hits.length) {
        guessedAt = g.n;
        break;
      }
      if (got > 0 && (!closest || got > closest.got)) closest = { n: g.n, w: g.w, got };
    }
    return {
      aliases: aliases.slice(0, 3),
      gain: hits.length,
      guessedAt,
      ...(guessedAt === null && closest ? { closest } : {}),
    };
  });
  return oracle;
};

// ───────── what one game's HARs hold
type WsGuess = { playerId: string; word: string; wordCount: number; syncCreatedAt: number };
type WsPlayer = {
  playerId: string;
  playerName: string;
  playerEmoji: string;
  joinedAt: number;
  leftAt?: number | null;
};
/** source/<id>.page.json: what the solved room page (and the browser's saved copy of the game) showed */
type Page = {
  players?: { id: number; emoji: string; joinedAt?: number; leftAt?: number }[];
  guesses: Guess[];
  /** only for games with no socket guesses */
  durationMs?: number;
  playedOn?: string;
  partial?: Game["partial"];
};
type SessionEvent = { name: string; ts: number; props?: { title?: string; guessCount?: number } };

const captureOf = (entries: HarEntry[], urlTitle: string) => {
  const sent: WsGuess[] = [];
  const players = new Map<string, WsPlayer>();
  let wsOpened = Infinity;
  for (const e of entries) {
    if (e._webSocketMessages?.length) wsOpened = Math.min(wsOpened, Date.parse(e.startedDateTime));
    for (const m of e._webSocketMessages ?? []) {
      const d = JSON.parse(m.data) as { type: string; data?: unknown };
      if (d.type === "guesses") sent.push(...(d.data as WsGuess[]));
      if (d.type === "player") {
        const p = d.data as WsPlayer;
        players.set(p.playerId, { ...players.get(p.playerId), ...p });
      }
    }
  }
  // the socket can deliver one guess twice; a repeat has the same author, word and timestamp
  const ws = [
    ...new Map(sent.map((w) => [`${w.playerId}\t${w.word}\t${w.syncCreatedAt}`, w])).values(),
  ];
  const echoed = sent.length - ws.length;
  let win: SessionEvent | undefined;
  for (const e of entries) {
    if (!e.request.url.endsWith("/api/session-sync") || !e.request.postData?.text) continue;
    for (const ev of (JSON.parse(e.request.postData.text) as { events: SessionEvent[] }).events)
      if (ev.name === "win_game" && ev.props?.title === urlTitle) win ??= ev;
  }
  const bundleEntry = entries.find((e) => e.request.url.includes("/puzzle-bundle/"));
  return {
    ws,
    echoed,
    players,
    wsOpened,
    win,
    bundle: bundleEntry
      ? (JSON.parse(must(bundleEntry.response.content.text)) as Bundle)
      : undefined,
    stats: (wikiDataId: number) => {
      const e = entries.find((x) =>
        new RegExp(`/api/game/en/${wikiDataId}/stats`).test(x.request.url),
      );
      return e ? siteStatsOf(e) : undefined;
    },
  };
};

const siteStatsOf = (e: HarEntry): { stats: SiteStats; on: string } => {
  const s = JSON.parse(must(e.response.content.text)) as Record<string, any>;
  return {
    on: e.startedDateTime.slice(0, 10),
    stats: {
      playedCount: s.playedCount,
      solvedCount: s.solvedCount,
      medianGuessCount: s.medianGuessCount,
      medianDurationSeconds: s.medianDurationSeconds,
      medianAccuracy: s.medianAccuracy,
      giveUpRate: s.giveUpRate,
      usedHintRate: s.usedHintRate,
      histogram: s.histogram.data
        .filter((d: any) => d.bin !== null)
        .map((d: any) => ({ min: d.binMin, max: d.binMax, value: d.value })),
      histogramOverflow: s.histogram.data.find((d: any) => d.bin === null)?.value ?? 0,
    },
  };
};

const clock = (ms: number) =>
  `${Math.floor(ms / 60_000)}:${String(Math.round((ms % 60_000) / 1000)).padStart(2, "0")}`;
const playerNo = (name: string) => Number(name.replaceAll(/\D/g, ""));
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

// ───────── each game: guesses, players and timing from whatever its files hold
type Built = {
  game: Omit<Game, "oracle" | "source">;
  source: string[];
  engine: Engine;
  article: Article;
};
const built = new Map<string, Built>();
for (const g of manifest.games) {
  const entries: HarEntry[] = [];
  for (const f of g.hars)
    entries.push(
      ...(await readJson<{ log: { entries: HarEntry[] } }>(`${harDir}/${f}`)).log.entries,
    );
  const cap = captureOf(entries, g.title.replaceAll(" ", "_"));
  const page = (await exists(`${srcDir}/${g.id}.page.json`))
    ? await readJson<Page>(`${srcDir}/${g.id}.page.json`)
    : undefined;
  const bundle = cap.bundle ?? (await readJson<Bundle>(`${srcDir}/${g.id}.bundle.json`));
  const E = engine(bundle);
  const source: string[] = [];
  // typed on the binding, not just the arrow, so TypeScript treats a call as ending the path
  const fail: (msg: string) => never = (msg) => {
    throw Error(`${g.id}: ${msg}`);
  };
  const expected = cap.win?.props?.guessCount ?? page?.guesses.length;

  let guesses: Guess[];
  let players: Player[];
  let timing: Game["timing"];
  let playedOn: string;
  if (cap.ws.length > 0) {
    // a player message whose join is after the win comes from a later rejoin: its join time is not this game's
    const live = [...cap.players.values()].filter((p) => !cap.win || p.joinedAt <= cap.win.ts);
    const idOf = new Map(live.map((p) => [p.playerId, playerNo(p.playerName)] as const));
    const fromPage = new Set<number>();
    if (page) {
      if (page.guesses.length !== cap.ws.length)
        fail(`${cap.ws.length} socket guesses, ${page.guesses.length} on the page`);
      // the socket delivers guesses in the page's order
      cap.ws.forEach((w, i) => {
        const s = must(page.guesses[i]);
        if (s.w !== w.word || s.h !== w.wordCount)
          fail(`guess ${i + 1} is ${w.word} on the socket, ${s.w} on the page`);
        const known = idOf.get(w.playerId);
        if (known !== undefined && known !== s.p)
          fail(`${w.playerId} is Player ${known} on the socket, ${s.p} on the page`);
        if (known === undefined) fromPage.add(s.p);
        idOf.set(w.playerId, s.p);
      });
    }
    const unnamed = cap.ws.find((w) => !idOf.has(w.playerId));
    if (unnamed) fail(`no author for ${unnamed.playerId}: add source/${g.id}.page.json`);
    if (!cap.win) fail("no win_game event in the HARs");
    const joinOf = new Map<number, { emoji: string; joinedAt?: number; leftAt?: number }>();
    for (const p of live)
      joinOf.set(playerNo(p.playerName), {
        emoji: p.playerEmoji,
        joinedAt: p.joinedAt,
        ...(p.leftAt ? { leftAt: p.leftAt } : {}),
      });
    for (const p of page?.players ?? []) joinOf.set(p.id, { ...joinOf.get(p.id), ...p });
    const t0 = Math.min(...[...joinOf.values()].flatMap((p) => (p.joinedAt ? [p.joinedAt] : [])));
    const sorted = cap.ws.toSorted((a, b) => a.syncCreatedAt - b.syncCreatedAt);
    const reordered = sorted.filter((w, i) => w !== cap.ws[i]).length;
    guesses = sorted.map((w, i) => ({
      n: i + 1,
      p: must(idOf.get(w.playerId)),
      w: w.word,
      h: w.wordCount,
      t: w.syncCreatedAt - t0,
    }));
    const rejoined: string[] = [];
    players = [...joinOf].map(([id, p]) => {
      const first = guesses.find((x) => x.p === id)?.t;
      let joinedMs = p.joinedAt === undefined ? 0 : p.joinedAt - t0;
      if (first !== undefined && first < joinedMs) {
        rejoined.push(`Player ${id}`);
        joinedMs = first;
      }
      return {
        id,
        emoji: p.emoji,
        label: `Player ${id}`,
        joinedMs,
        ...(p.leftAt ? { leftMs: p.leftAt - t0 } : {}),
      };
    });
    players.sort((a, b) => must(a.joinedMs) - must(b.joinedMs));
    timing = {
      kind: "recorded",
      durationMs: cap.win.ts - t0,
      firstGuessMs: must(must(guesses[0]).t),
      note: "Clock starts when the first player joined the room. Each guess is stamped by its author's browser (syncCreatedAt), so cross-player order can be off by a few hundred ms.",
    };
    playedOn = day(t0);
    source.push(
      `${guesses.length} guesses from the room WebSocket 'guesses' messages (word, hit count, author, timestamp)${
        cap.wsOpened > cap.win.ts
          ? `, replayed by the server when the capturing browser rejoined the room on ${day(cap.wsOpened)}; each keeps its original timestamp`
          : ""
      }.${cap.win.props?.guessCount === undefined ? "" : ` The site's own win event reports guessCount ${cap.win.props.guessCount}.`}`,
      `${reordered} guesses arrived out of timestamp order; n follows timestamps.`,
    );
    if (cap.echoed > 0)
      source.push(
        `The socket delivered ${cap.echoed} guesses twice (same author, word and timestamp); each is counted once.`,
      );
    if (fromPage.size > 0)
      source.push(
        `Authors for ${[...fromPage].map((p) => `Player ${p}`).join(", ")} come from the solved room page's guess list (source/${g.id}.page.json): the socket delivers guesses in the page's order, and each player id maps to exactly one player there.`,
      );
    if (page?.players?.some((p) => p.joinedAt))
      source.push(
        `Player join and leave times from the browser's saved copy of the game (source/${g.id}.page.json).`,
      );
    if (rejoined.length > 0)
      source.push(
        `${rejoined.join(", ")}: the saved join time is after their first guess (a re-join), so their time in the room starts at that first guess instead.`,
      );
  } else {
    if (!page?.durationMs || !page.playedOn)
      fail(`no socket guesses: source/${g.id}.page.json needs guesses, durationMs and playedOn`);
    guesses = page.guesses;
    players = (page.players ?? []).map((p) => ({
      id: p.id,
      emoji: p.emoji,
      label: `Player ${p.id}`,
    }));
    timing = {
      kind: "uniform",
      durationMs: page.durationMs,
      note: `Only the total duration (${clock(page.durationMs)}) was captured. Per-guess times are not recorded; charts that need them spread the guesses evenly.`,
    };
    playedOn = page.playedOn;
    source.push(
      `${guesses.length} guesses, authors and hit counts read from the solved room page (source/${g.id}.page.json); the total duration was recorded with them.`,
    );
  }
  if (expected !== undefined && expected !== guesses.length)
    fail(`${guesses.length} guesses, expected ${expected}`);

  revealOrder(E, guesses);
  const article = articleOf(E, g.title, guesses);
  source.push(
    cap.bundle
      ? "Article and lemma tables come from the puzzle-bundle JSON in the same capture."
      : `Article and lemma tables come from the game's own puzzle-bundle (source/${g.id}.bundle.json, a public file the game page loads).`,
    `All ${guesses.length} recorded hit counts are reproduced exactly by the matching rule in build-games.ts (token lemma tables, matched case-sensitively like the game does).`,
  );
  if (await exists(`${srcDir}/${g.id}.article.json`)) {
    const want = (await readJson<Article>(`${srcDir}/${g.id}.article.json`)).blocks.flatMap((b) =>
      b.parts.filter((p) => typeof p !== "string"),
    );
    const got = article.blocks.flatMap((b) => b.parts.filter((p) => typeof p !== "string"));
    const bad = got.filter((w, k) => want[k]?.at !== w.at).length;
    if (want.length !== got.length || bad > 0)
      fail(
        `article disagrees with source/${g.id}.article.json: ${want.length} vs ${got.length} hidden words, ${bad} reveal times differ`,
      );
    source.push(
      `Every hidden word's reveal time also matches the solved article observed in the browser (source/${g.id}.article.json).`,
    );
  }
  const stats = cap.stats(bundle.wikiDataId);
  if (stats)
    source.push(
      `Site statistics as the stats API reported them on ${stats.on}, when the capture was made.`,
    );
  built.set(g.id, {
    engine: E,
    article,
    source,
    game: {
      id: g.id,
      title: g.title,
      playedOn,
      timing,
      players,
      guesses,
      articleFile: `${g.id}.article.json`,
      freeWords: [...free].sort(),
      ...(stats ? { siteStats: stats.stats } : {}),
      ...(page?.partial ? { partial: page.partial } : {}),
    },
  });
}

// ───────── baselines need every article (the naive guesser plays another game's commonest words), then write
const out = `${here}/data`;
await mkdir(out, { recursive: true });
const write = async (name: string, v: unknown) => writeFile(`${out}/${name}`, JSON.stringify(v));
for (const g of manifest.games) {
  const b = must(built.get(g.id));
  const prior =
    built.get(g.priorFrom) ??
    (() => {
      throw Error(`${g.id}: priorFrom ${g.priorFrom} is not a game`);
    })();
  const game: Game = {
    ...b.game,
    oracle: baselines(b.engine, b.game.guesses, commonWords(prior.article), prior.game.title),
    source: [
      ...b.source,
      `Words shown from the start (freeWords) are inferred from a solved article (source/${manifest.freeWordsFrom}), not read from the site. The game is case-sensitive about it (lower-case 's' is shown, the 'S' of 'O.S.' is hidden), so a capitalised word only counts as shown if it appears that way there.`,
      `Baselines: 'greedy' plays the word that opens most new words each move with full knowledge of the article (never the title); 'prior' plays ${prior.game.title}'s commonest words in order. Both assume the matching rule above also holds for words nobody tried.`,
      ...g.notes,
    ],
  };
  await write(`${g.id}.json`, game);
  await write(`${g.id}.article.json`, b.article);
  const hidden = b.article.blocks.flatMap((x) => x.parts.filter((p) => typeof p !== "string"));
  console.log(
    `${g.id}: ${game.guesses.length} guesses, ${game.timing.kind} timing ${clock(game.timing.durationMs)}, ${hidden.filter((w) => w.player).length}/${hidden.length} hidden words opened${game.siteStats ? ", site stats" : ""}`,
  );
}
await write("games.json", {
  games: manifest.games.map((g) => ({ id: g.id, title: g.title, file: `${g.id}.json` })),
} satisfies GameIndex);
