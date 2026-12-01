/** Data section: the files behind every chart, where each number came from, and the raw guesses of any game. */
import { esc, need, must } from "@viz/kit";
import type { Loaded } from "./model.js";
import { CLASS_LABEL, fmtClock } from "./model.js";
import type { Ctx, TabFn } from "./ui.js";
import { pcolor, section, who } from "./ui.js";

const COLS = ["n", "t", "p", "w", "h", "new", "kind"] as const;
type Col = (typeof COLS)[number];
let sortCol: Col = "n";
let sortDir = 1;
let filterText = "";
let filterPlayer = "";
let pickedGame = "";

const filesOf = (all: Loaded[]) =>
  [
    ["data/games.json", "index of games"],
    ...all.flatMap(({ game }) => [
      [
        `data/${game.id}.json`,
        `${game.title}: players, guesses, timing${game.oracle ? ", baseline" : ""}${game.siteStats ? ", site stats" : ""}`,
      ],
      [
        `data/${game.articleFile}`,
        `${game.title}: article blocks with the guess that revealed each word`,
      ],
    ]),
  ] as const;

const sourcesOf = ({ game }: Loaded) =>
  `<h3>${esc(game.title)}</h3><ul class="find-list">${[
    ...game.source,
    `Timing: ${game.timing.note}`,
    ...(game.partial ? [`${game.partial.label}: ${game.partial.note}`] : []),
    `${game.freeWords.length} words are treated as shown from the start (inferred).`,
  ]
    .map((s) => `<li>${esc(s)}</li>`)
    .join("")}</ul>`;

const rowsOf = (L: Loaded) => {
  const rec = L.game.timing.kind === "recorded";
  const idx = L.game.guesses.map((g) => ({
    n: g.n,
    t: rec ? must(g.t) : 0,
    p: g.p,
    w: g.w,
    h: g.h,
    new: must(L.newWords[g.n]),
    kind: CLASS_LABEL[must(L.classes[g.n - 1])],
  }));
  return idx
    .filter(
      (r) =>
        (!filterPlayer || String(r.p) === filterPlayer) &&
        (!filterText || r.w.includes(filterText.toLowerCase())),
    )
    .toSorted((a, b) => {
      const x = a[sortCol];
      const y = b[sortCol];
      return (
        (typeof x === "string" && typeof y === "string"
          ? x.localeCompare(y)
          : Number(x) - Number(y)) * sortDir
      );
    });
};

const th = (col: Col, label: string, num = true) =>
  `<th class="${num ? "n " : ""}sortable" data-col="${col}" aria-sort="${sortCol === col ? (sortDir > 0 ? "ascending" : "descending") : "none"}">${label}${sortCol === col ? (sortDir > 0 ? " ▲" : " ▼") : ""}</th>`;

const tableOf = (L: Loaded) => {
  const { game } = L;
  const rec = game.timing.kind === "recorded";
  const rs = rowsOf(L);
  const body = rs
    .map(
      (r) =>
        `<tr class="clickable" data-open="${esc(game.id)}:${r.n}"><td class="n">${r.n}</td>${rec ? `<td class="n">${fmtClock(r.t)}</td>` : ""}<td><span class="swatch" style="background:${pcolor(r.p)}"></span> ${esc(who(L, r.p))}</td><td><b>${esc(r.w)}</b></td><td class="n">${r.h}</td><td class="n">${r.new}</td><td>${r.kind}</td></tr>`,
    )
    .join("");
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr>${th("n", "#")}${rec ? th("t", "time") : ""}${th("p", "player", false)}${th("w", "word", false)}${th("h", "hits")}${th("new", "new words")}${th("kind", "kind", false)}</tr></thead><tbody>${body}</tbody></table></div><p class="cap">${rs.length} of ${game.guesses.length} guesses shown.</p>`;
};

const filtersOf = (all: Loaded[], L: Loaded) =>
  `<div class="filters"><select id="fgame" aria-label="Game">${all
    .map(
      (x) =>
        `<option value="${esc(x.game.id)}" ${x === L ? "selected" : ""}>${esc(x.game.title)}</option>`,
    )
    .join(
      "",
    )}</select><input id="ftext" type="search" placeholder="filter by word" aria-label="Filter by word" value="${esc(filterText)}"><select id="fplayer" aria-label="Filter by player"><option value="">all players</option>${L.game.players
    .filter((p) => L.game.guesses.some((g) => g.p === p.id))
    .map(
      (p) =>
        `<option value="${p.id}" ${String(p.id) === filterPlayer ? "selected" : ""}>${esc(who(L, p.id))}</option>`,
    )
    .join("")}</select></div>`;

export const dataTab: TabFn = (el, c: Ctx) => {
  const { all } = c;
  const files = filesOf(all);
  const pick = () => all.find((x) => x.game.id === pickedGame) ?? c.L;
  el.innerHTML =
    section(
      "Files",
      "The page is driven only by these files; swap them and the charts follow.",
      `<ul class="find-list">${files.map(([f, d]) => `<li><a href="./${f}" download>${f}</a> <span class="faint" data-size="${f}"></span> — ${esc(d)}</li>`).join("")}</ul>`,
    ) +
    section(
      "Where the numbers came from",
      "Recorded facts and inferences are kept apart.",
      all.map(sourcesOf).join(""),
    ) +
    section(
      "Every guess",
      "Pick a game, click a header to sort, or click a row to open that guess in the game's Article replay.",
      `<div id="guesses"></div>`,
    );
  const guesses = need("#guesses", el);
  const draw = () => {
    const L = pick();
    guesses.innerHTML = `${filtersOf(all, L)}<div id="tbl">${tableOf(L)}</div>`;
  };
  const redrawTable = () => {
    need("#tbl", el).innerHTML = tableOf(pick());
  };
  draw();
  el.addEventListener("click", (e) => {
    const head = e.target instanceof Element ? e.target.closest<HTMLElement>("th.sortable") : null;
    const col = COLS.find((name) => name === head?.dataset["col"]);
    if (!col) return;
    sortDir = sortCol === col ? -sortDir : 1;
    sortCol = col;
    redrawTable();
  });
  el.addEventListener("input", (e) => {
    if (!(e.target instanceof HTMLInputElement)) return;
    filterText = e.target.value;
    redrawTable();
  });
  el.addEventListener("change", (e) => {
    if (!(e.target instanceof HTMLSelectElement)) return;
    if (e.target.id === "fplayer") filterPlayer = e.target.value;
    else if (e.target.id === "fgame") {
      pickedGame = e.target.value;
      filterPlayer = ""; // player ids differ between games
      draw();
      return;
    }
    redrawTable();
  });
  Promise.all(
    files.map(async ([f]) => {
      const text = await (await fetch(`./${f}`)).text();
      const s = el.querySelector<HTMLElement>(`[data-size="${f}"]`);
      if (s)
        s.textContent =
          text.length < 1024 ? `${text.length} B` : `${(text.length / 1024).toFixed(0)} KB`;
    }),
  ).catch((err: unknown) => {
    el.dataset["sizeError"] = String(err);
  });
  return {};
};
