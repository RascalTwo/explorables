// #91 · Word Search — try each first-letter cell four ways; a walk stops at its first miss.
// Only a cell holding word[0] can start the word, so every other cell costs one letter test. From a starting cell
// the word runs in a straight line in one of four directions (right, left, down, up), each a [row step, col step]
// pair, and cell k of that line is [r + dr * k, c + dc * k]. Stepping off the grid needs no bounds check:
// matrix[-1] and matrix[rows] are undefined, and the "?." turns the next lookup into undefined too, which is never
// equal to a letter, so the walk dies on its own. That also means the loop must return the moment k reaches the
// word's length, before the while test can compare undefined to word[k] == undefined and say yes.
// The four official cases are one direction each (cat top to bottom, dog left to right, fish bottom to top,
// fox right to left), and fish and fox are crowded with false starts, so all four directions are covered.
// ONE approach, deliberately. Joining every row and column into a string (and its reverse) and calling indexOf
// finds the same word, but you then have to turn a string offset back into grid coordinates: the same work
// moved elsewhere, with nothing on screen to watch differ (CONTRIBUTING Tier 3 §1-§3).
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

type Pair = [[number, number], [number, number]];
type Case = { matrix: string[][]; word: string; want?: Pair };

// The 4 official freeCodeCamp cases in the grader's order, then one of ours.
//   1 3x3, "cat"   top to bottom down column 1; the walk from (0,1) right and left dies early, the first
//                  start already finds it going down
//   2 3x3, "dog"   left to right along row 0, found on the very first start with the very first direction
//   3 4x4, "fish"  bottom to top up column 3, after false starts at (1,2) and (2,0)
//   4 4x4, "fox"   right to left along row 1, after a false start at (0,0)
//   5 3x3, "z"     ours: a one-letter word, so the start and the end are the same cell
const CASES: Case[] = [
  {
    matrix: [
      ["a", "c", "t"],
      ["t", "a", "t"],
      ["c", "t", "c"],
    ],
    word: "cat",
    want: [
      [0, 1],
      [2, 1],
    ],
  },
  {
    matrix: [
      ["d", "o", "g"],
      ["o", "g", "d"],
      ["d", "g", "o"],
    ],
    word: "dog",
    want: [
      [0, 0],
      [0, 2],
    ],
  },
  {
    matrix: [
      ["h", "i", "s", "h"],
      ["i", "s", "f", "s"],
      ["f", "s", "i", "i"],
      ["s", "h", "i", "f"],
    ],
    word: "fish",
    want: [
      [3, 3],
      [0, 3],
    ],
  },
  {
    matrix: [
      ["f", "x", "o", "x"],
      ["o", "x", "o", "f"],
      ["f", "o", "f", "x"],
      ["f", "x", "x", "o"],
    ],
    word: "fox",
    want: [
      [1, 3],
      [1, 1],
    ],
  },
  {
    matrix: [
      ["a", "b", "c"],
      ["d", "e", "z"],
      ["f", "g", "h"],
    ],
    word: "z",
  },
];
const OFFICIAL = 4; // CASES[0..3] are freeCodeCamp's; the rest are ours.

// [row step, col step], in the order the code tries them.
const DIRS: { d: [number, number]; arrow: string; name: string }[] = [
  { d: [0, 1], arrow: "→", name: "right" },
  { d: [0, -1], arrow: "←", name: "left" },
  { d: [1, 0], arrow: "↓", name: "down" },
  { d: [-1, 0], arrow: "↑", name: "up" },
];

const at = (g: string[][], r: number, c: number) => g[r]?.[c];
const show = (p: Pair | null) => (p ? `[[${p[0].join(", ")}], [${p[1].join(", ")}]]` : "null");
const same = (a: Pair | null, b: Pair | null) => JSON.stringify(a) === JSON.stringify(b);

// One start cell's outcome in one direction: how many letters matched before the walk died.
type Walk = { arrow: string; got: number; hit: boolean };
type Start = { r: number; c: number; walks: Walk[] };

// How many letters of word match from (r, c) stepping (dr, dc): the walk dies at the first letter that disagrees.
function walkLen(g: string[][], word: string, r: number, c: number, dr: number, dc: number) {
  let k = 0;
  while (k < word.length && at(g, r + dr * k, c + dc * k) === word[k]) k++;
  return k;
}

// The solution, instrumented only enough for the demo to draw it: every first-letter cell it tried, and how far
// each direction got. It stops at the first full match, exactly like the real loop.
function search(g: string[][], word: string) {
  const starts: Start[] = [];
  let cells = 0;
  let found: Pair | null = null;
  const last = word.length - 1;
  outer: for (let r = 0; r < g.length; r++) {
    const row = g[r] ?? [];
    for (let c = 0; c < row.length; c++) {
      cells++;
      if (row[c] !== word[0]) continue;
      const s: Start = { r, c, walks: [] };
      starts.push(s);
      for (const {
        d: [dr, dc],
        arrow,
      } of DIRS) {
        const k = walkLen(g, word, r, c, dr, dc);
        s.walks.push({ arrow, got: k, hit: k > last });
        if (k > last) {
          found = [
            [r, c],
            [r + dr * last, c + dc * last],
          ];
          break outer;
        }
      }
    }
  }
  return { found, starts, cells };
}

// "act/tat/ctc" <-> [["a","c","t"],...]: one token per row, each letter one cell.
const toGrid = (s: string) =>
  s
    .toLowerCase()
    .split(/[\s/,]+/u)
    .filter((x) => x !== "")
    .map((row) => Array.from(row));
const toText = (g: string[][]) => g.map((r) => r.join("")).join(" ");

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .ws-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .ws-grid { display:flex; flex-direction:column; gap:4px; align-self:flex-start; }
    .ws-row { display:flex; gap:4px; }
    .ws-c { font:700 15px var(--mono); width:34px; height:32px; display:flex; align-items:center; justify-content:center; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); position:relative; }
    .ws-c.try { border-color:var(--accent); color:var(--text); }
    .ws-c.hit { border-color:var(--good); background:var(--good); color:var(--bg); }
    .ws-c i { position:absolute; top:-7px; right:-5px; font:700 9px var(--mono); font-style:normal; color:var(--bg); background:var(--accent); border-radius:8px; padding:0 4px; }
    .ws-c.hit i { background:var(--bg); color:var(--good); }
    .ws-list { display:flex; flex-direction:column; gap:4px; }
    .ws-s { font:12.5px var(--mono); color:var(--muted); padding:5px 10px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); align-self:flex-start; }
    .ws-s.win { border-color:var(--good); }
    .ws-s b { color:var(--text); }
    .ws-s .ok { color:var(--good); font-weight:700; }
    .ws-ops { font:12px var(--mono); color:var(--muted); }
  `,
    ),
  );
}

function mount(host: HTMLElement) {
  ensureStyle();
  const ctl = el("div", "controls");
  const gridInp = el("input");
  gridInp.type = "text";
  gridInp.value = toText(CASES[2]?.matrix ?? []);
  gridInp.style.width = "300px";
  const wordInp = el("input");
  wordInp.type = "text";
  wordInp.value = CASES[2]?.word ?? "";
  wordInp.style.width = "110px";
  ctl.append(
    el("span", "ctl-label", "rows (one token each)"),
    gridInp,
    el("span", "ctl-label", "word"),
    wordInp,
  );
  const pre = el("div", "controls");
  CASES.forEach((cs, i) => {
    const b = el("button", "chip", `${i + 1}`);
    b.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    b.addEventListener("click", () => {
      gridInp.value = toText(cs.matrix);
      wordInp.value = cs.word;
      render();
    });
    pre.append(b);
  });
  const out = el("div");
  host.append(ctl, pre, out);
  gridInp.addEventListener("input", render);
  wordInp.addEventListener("input", render);
  render();

  function render() {
    const g = toGrid(gridInp.value);
    const word = wordInp.value.toLowerCase();
    out.innerHTML = "";
    if (g.length === 0 || word === "") {
      out.append(
        el("div", "note", "Type some rows of letters (one token per row) and a word to find."),
      );
      return;
    }
    const { found, starts, cells } = search(g, word);
    const last = word.length - 1;
    const idx = CASES.findIndex((cs) => cs.word === word && toText(cs.matrix) === toText(g));
    const want = idx >= 0 && idx < OFFICIAL ? CASES[idx]?.want : undefined;
    const wrap = el("div", "ws-wrap");

    const line = el("div", "result-line");
    line.append(
      el(
        "span",
        `badge ${want === undefined || same(want, found) ? "ok" : "no"}`,
        `findWord(${g.length} rows, "${esc(word)}") → ${show(found)}`,
      ),
    );
    if (want !== undefined)
      line.append(el("span", "more", "matches freeCodeCamp's expected output"));
    wrap.append(line);

    // The board: found cells solid green, every first-letter cell the loop tried outlined, numbered in the order tried.
    const onPath = new Set<string>();
    if (found) {
      const [[r0, c0], [r1, c1]] = found;
      const dr = Math.sign(r1 - r0);
      const dc = Math.sign(c1 - c0);
      for (let k = 0; k <= last; k++) onPath.add(`${r0 + dr * k},${c0 + dc * k}`);
    }
    const board = el("div", "ws-grid");
    g.forEach((row, r) => {
      const rowEl = el("div", "ws-row");
      row.forEach((ch, c) => {
        const order = starts.findIndex((s) => s.r === r && s.c === c);
        const cls = onPath.has(`${r},${c}`) ? "hit" : order >= 0 ? "try" : "";
        rowEl.append(
          el("span", `ws-c ${cls}`, `${esc(ch)}${order >= 0 ? `<i>${order + 1}</i>` : ""}`),
        );
      });
      board.append(rowEl);
    });
    wrap.append(board);

    const list = el("div", "ws-list");
    starts.forEach((s, i) => {
      const win = found !== null && s.walks.some((w) => w.hit);
      const parts = s.walks.map((w) =>
        w.hit
          ? `<span class="ok">${w.arrow} ${w.got}/${word.length} ✓</span>`
          : `${w.arrow} ${w.got}/${word.length}`,
      );
      list.append(
        el(
          "div",
          `ws-s${win ? " win" : ""}`,
          `start ${i + 1} at <b>(${s.r}, ${s.c})</b>: ${parts.join(" &nbsp; ")}`,
        ),
      );
    });
    wrap.append(list);
    wrap.append(
      el(
        "div",
        "ws-ops",
        `${cells} cell${cells === 1 ? "" : "s"} looked at, ${starts.length} worth walking from`,
      ),
    );
    wrap.append(el("div", "note", noteFor(found, starts, word)));
    out.append(wrap);
  }
}

// What did THIS input exercise?
function noteFor(found: Pair | null, starts: Start[], word: string) {
  if (found === null)
    return `No start cell grew into <b>${esc(word)}</b> in any of the four directions, so the search ends with <code class='inl'>null</code>. The challenge promises this never happens; it is here because you can type anything.`;
  const win = starts.at(-1)?.walks.at(-1);
  const name = DIRS.find((d) => d.arrow === win?.arrow)?.name ?? "";
  const bits = [
    `Found going <b>${name}</b> from <b>(${String(found[0])})</b> to <b>(${String(found[1])})</b>.`,
  ];
  if (word.length === 1)
    bits.push(
      "A one-letter word starts and ends on the same cell: the first direction tried already matches, with last = 0.",
    );
  else if (starts.length > 1)
    bits.push(
      `${starts.length - 1} earlier start${starts.length === 2 ? "" : "s"} held the same first letter and went nowhere, which is why the walk stops at the first letter that disagrees instead of reading the whole word.`,
    );
  const partial = starts.some((s) => s.walks.some((w) => !w.hit && w.got > 0));
  if (partial)
    bits.push(
      "Some walks matched a letter or two and then died; a matching prefix is not a match.",
    );
  return bits.join(" ");
}

// ── STEP — scan for the first letter, then walk the four directions ──────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">findWord</span>(<span class="tok" data-t="arg">matrix, word</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> <span class="tok" data-t="dirs">dirs</span> = [[0, 1], [0, -1], [1, 0], [-1, 0]];`,
  },
  {
    ln: 3,
    html: `  <span class="k">const</span> <span class="tok" data-t="last">last</span> = word.length - 1;`,
  },
  {
    ln: 4,
    html: `  <span class="k">for</span> (<span class="k">let</span> <span class="tok" data-t="r">r</span> = 0; r &lt; matrix.length; r++) {`,
  },
  {
    ln: 5,
    html: `    <span class="k">for</span> (<span class="k">let</span> <span class="tok" data-t="c">c</span> = 0; c &lt; matrix[r].length; c++) {`,
  },
  {
    ln: 6,
    html: `      <span class="k">if</span> (<span class="tok" data-t="first">matrix[r][c] !== word[0]</span>) <span class="k">continue</span>;`,
  },
  {
    ln: 7,
    html: `      <span class="k">for</span> (<span class="k">const</span> [<span class="tok" data-t="d">dr, dc</span>] <span class="k">of</span> dirs) {`,
  },
  {
    ln: 8,
    html: `        <span class="k">let</span> <span class="tok" data-t="k">k</span> = 0;`,
  },
  {
    ln: 9,
    html: `        <span class="k">while</span> (<span class="tok" data-t="walk">matrix[r + dr * k]?.[c + dc * k] === word[k]</span>) {`,
  },
  { ln: 10, html: `          <span class="tok" data-t="kinc">k++</span>;` },
  {
    ln: 11,
    html: `          <span class="k">if</span> (<span class="tok" data-t="done">k &gt; last</span>) <span class="k">return</span> <span class="tok" data-t="ret">[[r, c], [r + dr * last, c + dc * last]]</span>;`,
  },
  { ln: 12, html: `        }` },
  { ln: 13, html: `      }` },
  { ln: 14, html: `    }` },
  { ln: 15, html: `  }` },
  { ln: 16, html: `  <span class="k">return</span> <span class="tok" data-t="none">null</span>;` },
  { ln: 17, html: `}` },
];

function trace(idx: number) {
  const cs = CASES[Math.max(1, Math.min(CASES.length, idx)) - 1];
  if (!cs) throw new Error("no case");
  const g = cs.matrix;
  const word = cs.word;
  const last = word.length - 1;
  const steps: DbgStep[] = [];
  const q = JSON.stringify;
  // Live loop state. -1 means the loop has not started; S() gates what each line may show.
  let r = -1;
  let c = -1;
  let di = -1;
  let k = -1;

  // The grid, one string per row: [x] is the start cell, (x) a cell the current walk has matched.
  const board = () =>
    g.map((row, rr) =>
      row
        .map((ch, cc) => {
          if (rr === r && cc === c) return `[${ch}]`;
          const [dr, dc] = DIRS[di]?.d ?? [0, 0];
          for (let j = 1; j < k; j++) if (rr === r + dr * j && cc === c + dc * j) return `(${ch})`;
          return ` ${ch} `;
        })
        .join(" "),
    );

  const S = (
    line: number,
    note: string,
    x: {
      focus?: string;
      changed?: string[];
      eval?: { expr: string; val: boolean };
      done?: boolean;
      result?: string;
    } = {},
  ) => {
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = { word: q(word) };
    if (line >= 2) vars["dirs"] = "[→, ←, ↓, ↑]";
    if (line >= 3) vars["last"] = last;
    if (line >= 4 && line <= 15) vars["r"] = r;
    if (line >= 5 && line <= 14) vars["c"] = c;
    if (line >= 7 && line <= 13) vars["dr, dc"] = (DIRS[di]?.d ?? [0, 0]).join(", ");
    if (line >= 8 && line <= 12) vars["k"] = k;
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.result,
      frames: [
        {
          title: `findWord(matrix, ${q(word)})`,
          vars,
          changed: x.changed ?? [],
          structs: [{ label: "matrix", items: board() }],
          ret: x.result === undefined ? undefined : { value: x.result },
        },
      ],
    });
  };

  S(
    1,
    `A ${g.length}x${g[0]?.length ?? 0} grid and the word <b>${q(word)}</b> come in. Return where the word starts and where it ends. It sits in a straight line, in one of four directions, exactly once.`,
    { focus: "arg" },
  );
  S(
    2,
    `The four directions as <b>[row step, col step]</b>: right (0, 1), left (0, -1), down (1, 0), up (-1, 0). Cell <b>k</b> of a walk is then <code class='inl'>[r + dr * k, c + dc * k]</code>. No diagonals: the statement lists these four.`,
    { focus: "dirs", changed: ["dirs"] },
  );
  S(
    3,
    `<b>last = ${last}</b> is how far the end of the word is from its start. It also gives the answer's second pair, <code class='inl'>[r + dr * last, c + dc * last]</code>.`,
    { focus: "last", changed: ["last"] },
  );

  // One direction's walk (lines 9 to 11). True once the whole word matched.
  const walk = (dr: number, dc: number, name: string): boolean => {
    for (;;) {
      const rr = r + dr * k;
      const cc = c + dc * k;
      const letter = at(g, rr, cc);
      const ok = letter === word[k];
      const shown = letter === undefined ? "undefined" : q(letter);
      S(
        9,
        ok
          ? `Cell k=${k} is <b>(${rr}, ${cc})</b> = ${q(letter)}, and <code class='inl'>word[${k}]</code> is ${q(word[k])}. They agree, so the walk goes on.`
          : letter === undefined
            ? `Cell k=${k} would be <b>(${rr}, ${cc})</b>, which is off the grid. Reading outside an array gives <code class='inl'>undefined</code> (and <code class='inl'>?.</code> covers a row that does not exist), which never equals a letter, so no bounds check is needed. <b>${name}</b> is dead after ${k} letter${k === 1 ? "" : "s"}.`
            : `Cell k=${k} is <b>(${rr}, ${cc})</b> = ${q(letter)}, but <code class='inl'>word[${k}]</code> is ${q(word[k])}. They disagree, so <b>${name}</b> is dead after ${k} matching letter${k === 1 ? "" : "s"}: a prefix is not the word.`,
        {
          focus: "walk",
          eval: { expr: `${shown} === ${q(word[k])}`, val: ok },
        },
      );
      if (!ok) return false;
      k++;
      S(10, `One more letter matched, so <b>k = ${k}</b>.`, { focus: "kinc", changed: ["k"] });
      if (k > last) {
        const end: [number, number] = [r + dr * last, c + dc * last];
        const result = show([[r, c], end]);
        S(
          11,
          `<b>k = ${k} &gt; last = ${last}</b>: all ${word.length} letter${word.length === 1 ? "" : "s"} matched, ${name} from <b>(${r}, ${c})</b> to <b>(${String(end)})</b>. Return now: the loop test on line 9 would otherwise compare <code class='inl'>undefined</code> to <code class='inl'>word[${k}]</code>, which is also <code class='inl'>undefined</code>, and wrongly call it a match.`,
          {
            focus: "ret",
            eval: { expr: `${k} > ${last}`, val: true },
            done: true,
            result,
          },
        );
        return true;
      }
      S(
        11,
        `<b>${k} &gt; ${last}</b> is false: ${word.length - k} letter${word.length - k === 1 ? "" : "s"} still to match. Back to the while test.`,
        { focus: "done", eval: { expr: `${k} > ${last}`, val: false } },
      );
    }
  };

  for (r = 0; r < g.length; r++) {
    const row = g[r] ?? [];
    c = -1;
    di = -1;
    k = -1;
    S(4, `Row <b>${r}</b>: look at each of its ${row.length} cells in turn.`, {
      focus: "r",
      changed: ["r"],
    });
    for (c = 0; c < row.length; c++) {
      const ch = row[c] ?? "";
      S(5, `Next cell: column <b>${c}</b>, which holds <b>${q(ch)}</b>.`, {
        focus: "c",
        changed: ["c"],
      });
      const first = ch === word[0];
      S(
        6,
        first
          ? `${q(ch)} is the word's first letter, so the word could start here. Do not skip: try the four directions from <b>(${r}, ${c})</b>.`
          : `${q(ch)} is not ${q(word[0])}, so no word starts on this cell and <code class='inl'>continue</code> moves on. One letter test is all it costs.`,
        {
          focus: "first",
          eval: { expr: `"${ch}" !== "${word[0]}"`, val: !first },
        },
      );
      if (!first) continue;
      for (const [i, dir] of DIRS.entries()) {
        di = i;
        const {
          d: [dr, dc],
          arrow,
          name,
        } = dir;
        k = -1;
        S(7, `Try <b>${name}</b> ${arrow}, the step (${dr}, ${dc}) per letter.`, {
          focus: "d",
          changed: ["dr, dc"],
        });
        k = 0;
        S(8, `Nothing matched in this direction yet: <b>k = 0</b>.`, {
          focus: "k",
          changed: ["k"],
        });
        if (walk(dr, dc, name)) return steps;
      }
      di = -1; // the direction loop is over: no walk is live for the next cell
      k = -1;
    }
  }
  // Unreachable for the official and curated cases (the word is always in the grid); kept so the trace is total.
  S(16, `No start cell grew into the word: <b>null</b>.`, {
    focus: "none",
    done: true,
    result: "null",
  });
  return steps;
}

export default {
  n: 91,
  id: "word-search",
  title: "Word Search",
  dates: ["2025-11-09"],
  statement: `Given a matrix (an array of arrays) of single lowercase letters and a word to find, return the start and end indices of the word in the matrix. The word is in the matrix exactly once, in a straight line: left to right, right to left, top to bottom or bottom to top. <span class="rule">Example: for <code class="inl">[["a","c","t"], ["t","a","t"], ["c","t","c"]]</code> and <code class="inl">"cat"</code>, return <code class="inl">[[0, 1], [2, 1]]</code>: the <code class="inl">"c"</code> is at <code class="inl">[0, 1]</code> and the <code class="inl">"t"</code> at <code class="inl">[2, 1]</code>.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(rows * cols * 4 * len)",
      approach: `Scan every cell; only one holding the word's first letter can start it. From such a cell, try the four directions and walk letter by letter, stopping at the first letter that disagrees. Cell <i>k</i> of a walk is <code class='inl'>[r + dr * k, c + dc * k]</code>, and walking off the grid needs no bounds check because the lookup is <code class='inl'>undefined</code>. The board shows the cells the loop walked from (numbered, in order) and the answer in green; the list gives each walk's score, letters matched out of the word's length. The four official cases are one direction each, so between them they cover right, left, down and up. Type your own rows (one token per row, e.g. <code class='inl'>act tat ctc</code>) and a word, or pick a case; 1 to ${OFFICIAL} are freeCodeCamp's, case <b>5</b> (ours) is a one-letter word.`,
      code: `// Try each first-letter cell in four directions; stop a walk at the first mismatch.
function findWord(matrix: string[][], word: string): [number, number][] | null {
  const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  const last = word.length - 1;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] !== word[0]) continue;
      for (const [dr, dc] of dirs) {
        let k = 0;
        // A cell off the grid is undefined, which never equals a letter.
        while (matrix[r + dr * k]?.[c + dc * k] === word[k]) {
          k++;
          if (k > last) return [[r, c], [r + dr * last, c + dc * last]];
        }
      }
    }
  }
  return null;
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `Scan for the first letter (lines 5 and 6), then walk each direction one letter at a time (lines 9 to 11). In the state panel <b>[x]</b> is the start cell and <b>(x)</b> a letter the current walk has matched. Start on <b>case 1</b> (cat): the walk from (0, 1) goes right and dies, goes left and dies, and then finds it going down. <b>Case 2</b> (dog) is found on the first direction of the first start. <b>Case 3</b> (fish) has two false starts first, and <b>case 4</b> (fox) has one, with a start that matches a letter and then dies. <b>Case 5</b> (ours) is a one-letter word, where start and end are the same cell. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            label: "case =",
            value: 1,
            min: 1,
            max: CASES.length,
            presets: CASES.map((_, i) => i + 1),
            hint: `1-${CASES.length}: 1-${OFFICIAL} official, ${CASES.length - OFFICIAL} ours`,
          },
        }),
    },
  ],
} satisfies Challenge;
