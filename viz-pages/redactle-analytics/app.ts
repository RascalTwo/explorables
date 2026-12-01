// Shell: loads every game from data/, owns the shared playhead and the tabs.
import { esc, loadHash, saveHash, need, must } from "@viz/kit";
import type { Loaded } from "./model.js";
import { fmtClock, guessesAt, load } from "./model.js";
import { SECTIONS, TABS } from "./tabs.js";
import type { Article, Game, GameIndex } from "./types.js";
import type { Ctx, PH, TabApi } from "./ui.js";
import { installTooltip } from "./ui.js";

const SPEEDS = [1, 10, 60, 300];

// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- our own data/*.json, shaped by types.ts and written by build-games.ts
const getJson = async <T>(url: string): Promise<T> => (await fetch(url)).json() as Promise<T>;
const index = await getJson<GameIndex>("./data/games.json");
const all: Loaded[] = await Promise.all(
  index.games.map(async (g) => {
    const game = await getJson<Game>(`./data/${g.file}`);
    return load(game, await getJson<Article>(`./data/${game.articleFile}`));
  }),
);

const hash: unknown = loadHash();
const field = (key: string): unknown =>
  typeof hash === "object" && hash !== null ? Reflect.get(hash, key) : undefined;
const savedK = field("k");
let L = all.find((x) => x.game.id === field("g")) ?? must(all[0]);
// older links used tab=compare / tab=data, which are sections now
type Section = (typeof SECTIONS)[number]["id"];
const savedSection = SECTIONS.find((s) => s.id === field("s") || s.id === field("tab"));
let section: Section = savedSection?.id ?? "games";
let tab = TABS.find((t) => t.id === field("tab")) ?? must(TABS[0]);
let ph: PH = { k: 0, T: 0 };
let speed = 60;
let playing = false;
let api: TabApi = {};

const main = need("#main");
const scrub = need<HTMLInputElement>("#scrub");
const persist = () => saveHash({ g: L.game.id, s: section, tab: tab.id, k: ph.k });

const setT = (T: number) => {
  const dur = L.game.timing.durationMs;
  const t = Math.min(dur, Math.max(0, T));
  ph = { k: guessesAt(L, t), T: t };
  scrub.value = String(t);
  need("#clock").textContent = fmtClock(t);
  need("#clockSub").textContent =
    `guess ${ph.k} / ${L.game.guesses.length}${L.game.timing.kind === "uniform" ? " · time is illustrative" : t >= dur ? " · solved" : ""}`;
  api.onPlayhead?.(ph);
};
const seek = (k: number) => {
  pause();
  setT(must(L.t[Math.min(Math.max(0, k), L.game.guesses.length)]));
  persist();
};
const step = (d: number) => {
  pause();
  const N = L.game.guesses.length;
  const dur = L.game.timing.durationMs;
  if (d > 0 && ph.k >= N) return setT(dur);
  const base = ph.T >= dur && d < 0 ? N + 1 : ph.k; // the solve sits one step past the last guess
  setT(must(L.t[Math.min(N, Math.max(0, base + d))]));
  persist();
};

let raf = 0;
let last = 0;
const frame = (now: number) => {
  setT(ph.T + (now - last) * speed);
  last = now;
  if (ph.T >= L.game.timing.durationMs) return pause();
  raf = requestAnimationFrame(frame);
};
function play() {
  if (ph.T >= L.game.timing.durationMs) setT(0);
  playing = true;
  last = performance.now();
  raf = requestAnimationFrame(frame);
  need("#bPlay").textContent = "❚❚ Pause";
}
function pause() {
  playing = false;
  cancelAnimationFrame(raf);
  need("#bPlay").textContent = "▶ Play";
  persist();
}

const open = (gameId: string, k: number) => {
  const x = all.find((g) => g.game.id === gameId);
  if (!x) return;
  pause();
  L = x;
  section = "games";
  tab = TABS.find((t) => t.id === "replay") ?? tab;
  renderChrome();
  setT(must(L.t[Math.min(Math.max(0, k), L.game.guesses.length)]));
  renderTab();
  persist();
};
const ctx = (): Ctx => ({ L, all, ph, seek, open });
const renderTab = () => {
  const div = document.createElement("div");
  main.replaceChildren(div);
  const fn = section === "games" ? tab.fn : SECTIONS.find((s) => s.id === section)?.fn;
  api = fn?.(div, ctx()) ?? {};
  api.onPlayhead?.(ph);
};
const WHAT: Record<Exclude<Section, "games">, string> = {
  compare: "The games side by side. These views are about all the games at once, not one of them.",
  data: "The files behind every chart, where each number came from, and every guess of any game.",
};
const renderChrome = () => {
  need("#sections").innerHTML = SECTIONS.map(
    (s) =>
      `<button role="tab" data-section="${s.id}" aria-selected="${s.id === section}">${s.label}</button>`,
  ).join("");
  need("#gameView").hidden = section !== "games";
  need("#hint").hidden = section !== "games";
  need("#what").innerHTML =
    section === "games"
      ? `A Redactle game rebuilt from its network capture: who guessed what, and (where it was recorded) exactly when. ${
          L.game.timing.kind === "recorded"
            ? `<b>${esc(L.game.title)}</b> has real per-guess timestamps.`
            : `<b>${esc(L.game.title)}</b> only has its total length, so time-based views are labelled or disabled.`
        } Every number comes from <code>data/*.json</code>.`
      : WHAT[section];
  need("#games").innerHTML = all
    .map(
      (x) =>
        `<button class="game-pill" data-game="${esc(x.game.id)}" aria-pressed="${x === L}"><div class="gt">${esc(x.game.title)}</div><div class="gs">${x.game.guesses.length} guesses · ${fmtClock(x.game.timing.durationMs)} · timing ${x.game.timing.kind === "recorded" ? "recorded" : "illustrative"}</div></button>`,
    )
    .join("");
  need("#tabs").innerHTML = TABS.map(
    (t) => `<button role="tab" data-tab="${t.id}" aria-selected="${t === tab}">${t.label}</button>`,
  ).join("");
  need("#speeds").innerHTML =
    `<span>speed</span>${SPEEDS.map((s) => `<button data-speed="${s}" aria-pressed="${s === speed}">${s}×</button>`).join("")}`;
  scrub.max = String(L.game.timing.durationMs);
};
const switchGame = (x: Loaded) => {
  pause();
  L = x;
  renderChrome();
  setT(L.game.timing.durationMs);
  renderTab();
  persist();
};

const goTab = () => {
  renderChrome();
  renderTab();
  persist();
};
// first match wins, in this order: game pill, section, "open a guess", tab, speed, chart mark
const CLICKS: [string, (v: string, inMain: boolean) => void][] = [
  [
    "game",
    (v) => {
      const x = all.find((g) => g.game.id === v);
      if (x && x !== L) switchGame(x);
    },
  ],
  [
    "section",
    (v) => {
      section = SECTIONS.find((s) => s.id === v)?.id ?? section;
      if (section !== "games") pause();
      goTab();
    },
  ],
  ["open", (v) => open(v.split(":")[0] ?? "", Number(v.split(":")[1]))],
  [
    "tab",
    (v) => {
      section = "games";
      tab = TABS.find((x) => x.id === v) ?? tab;
      goTab();
    },
  ],
  [
    "speed",
    (v) => {
      speed = Number(v);
      renderChrome();
    },
  ],
  [
    "seek",
    (v, inMain) => {
      if (inMain) seek(Number(v));
    },
  ],
];
document.addEventListener("click", (e) => {
  const t = e.target instanceof Element ? e.target : null;
  if (!t) return;
  for (const [name, fn] of CLICKS) {
    const v = t.closest<HTMLElement>(`[data-${name}]`)?.dataset[name];
    if (v) {
      fn(v, main.contains(t));
      return;
    }
  }
});
need("#bPlay").addEventListener("click", () => (playing ? pause() : play()));
need("#bHome").addEventListener("click", () => seek(0));
need("#bEnd").addEventListener("click", () => {
  pause();
  setT(L.game.timing.durationMs);
  persist();
});
need("#bPrev").addEventListener("click", () => step(-1));
need("#bNext").addEventListener("click", () => step(1));
scrub.addEventListener("input", () => {
  pause();
  setT(Number(scrub.value));
});
scrub.addEventListener("change", persist);
document.addEventListener("keydown", (e) => {
  if (section !== "games") return;
  if (e.target instanceof HTMLInputElement && e.target.type !== "range") return;
  if (e.target instanceof HTMLSelectElement || e.metaKey || e.ctrlKey || e.altKey) return;
  const big = e.shiftKey ? 10 : 1;
  const keys: Record<string, () => void> = {
    " ": () => (playing ? pause() : play()),
    ArrowRight: () => step(big),
    ArrowLeft: () => step(-big),
    Home: () => seek(0),
    End: () => {
      pause();
      setT(L.game.timing.durationMs);
    },
    ArrowUp: () => {
      speed = must(SPEEDS[Math.min(SPEEDS.length - 1, SPEEDS.indexOf(speed) + 1)]);
      renderChrome();
    },
    ArrowDown: () => {
      speed = must(SPEEDS[Math.max(0, SPEEDS.indexOf(speed) - 1)]);
      renderChrome();
    },
  };
  const f = keys[e.key];
  if (!f || (e.target instanceof HTMLButtonElement && e.key === " ")) return;
  e.preventDefault();
  f();
});

// CC BY-SA: link each reused Wikipedia article and its history (the author list)
const wiki = (title: string) => encodeURIComponent(title.replaceAll(" ", "_"));
need("#creditArticles").innerHTML = `Articles from Wikipedia: ${all
  .map(
    ({ game: g }) =>
      `<a href="https://en.wikipedia.org/wiki/${wiki(g.title)}">${esc(g.title)}</a> (<a href="https://en.wikipedia.org/w/index.php?title=${wiki(g.title)}&amp;action=history">authors</a>)`,
  )
  .join(", ")}.`;

installTooltip(document.body);
renderChrome();
setT(
  typeof savedK === "number" && field("g") === L.game.id
    ? must(L.t[Math.min(Math.max(0, savedK), L.game.guesses.length)])
    : L.game.timing.durationMs,
);
renderTab();
