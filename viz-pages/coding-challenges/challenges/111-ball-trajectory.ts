// #111 · Ball Trajectory — step 1→2 again, but flip the direction that would leave the grid.
// The two marks give the velocity: (dr, dc) = position of the 2 minus position of the 1. The next cell is the 2
// plus that step, unless it falls off the grid. Rows and columns are independent walls, so each component is
// tested on its own and flipped alone: a top or bottom wall flips dr, a left or right wall flips dc, and a corner
// is simply both at once. Test the 2's cell plus the step against 0 and the grid's size, not the next cell's
// contents (a flipped step always lands back inside, because the ball moves one cell at a time).
// ONE approach, deliberately. Simulating the ball with a loop that reflects, or folding the unbounded position
// back with a modulo, reaches the same cell: the loop is this solution with a wrapper, and with a one-cell step
// the modulo is the same two comparisons written arithmetically (CONTRIBUTING Tier 3 §1-§2).
// Official 1 and 2 never touch a wall; 3 is the top, 4 the left, 5 a corner. The right and bottom walls, a grid
// that is not square, and a ball going straight into a wall (which comes straight back) are ours.
import { must } from "@viz/kit";
import { el, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

type Pos = [number, number];
type Case = { label: string; rows: number; cols: number; prev: Pos; cur: Pos; want?: Pos };

// The 5 official freeCodeCamp cases in the grader's order, then three of ours. All 4x4 unless said.
//   1 1 at [2,1], 2 at [2,2]   straight right, [2,3] is inside: no wall
//   2 1 at [1,2], 2 at [2,1]   down-left, [3,0] is inside (a corner cell, but the ball only arrives): no wall
//   3 1 at [1,0], 2 at [0,1]   up-right, the top wall flips the vertical step: [1,2]
//   4 1 at [3,1], 2 at [2,0]   up-left, the left wall flips the horizontal step: [1,1]
//   5 1 at [2,2], 2 at [3,3]   down-right into the corner, both flip: [2,2]
//   6 3x5, 1 at [0,3], 2 at [1,4]   ours: right wall on a grid that is not square, [2,3]
//   7 1 at [2,1], 2 at [3,2]        ours: the bottom wall, [2,3]
//   8 1 at [1,2], 2 at [0,2]        ours: straight up into the top wall, the ball comes straight back, [1,2]
const CASES: Case[] = [
  { label: "straight right", rows: 4, cols: 4, prev: [2, 1], cur: [2, 2], want: [2, 3] },
  { label: "diagonal, no bounce", rows: 4, cols: 4, prev: [1, 2], cur: [2, 1], want: [3, 0] },
  { label: "top wall", rows: 4, cols: 4, prev: [1, 0], cur: [0, 1], want: [1, 2] },
  { label: "left wall", rows: 4, cols: 4, prev: [3, 1], cur: [2, 0], want: [1, 1] },
  { label: "corner", rows: 4, cols: 4, prev: [2, 2], cur: [3, 3], want: [2, 2] },
  { label: "right wall, 3×5", rows: 3, cols: 5, prev: [0, 3], cur: [1, 4] },
  { label: "bottom wall", rows: 4, cols: 4, prev: [2, 1], cur: [3, 2] },
  { label: "straight up", rows: 4, cols: 4, prev: [1, 2], cur: [0, 2] },
];
const OFFICIAL = 5; // CASES[0..4] are freeCodeCamp's; the rest are ours.

const same = (a: Pos | null, b: Pos | null) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const show = (p: Pos) => `[${p[0]}, ${p[1]}]`;
const keyOf = (c: { rows: number; cols: number; prev: Pos; cur: Pos }) =>
  `${c.rows}x${c.cols}|${show(c.prev)}|${show(c.cur)}`;
const WANT = new Map(CASES.slice(0, OFFICIAL).map((c) => [keyOf(c), c.want]));

const matrixOf = (rows: number, cols: number, prev: Pos | null, cur: Pos | null) =>
  Array.from({ length: rows }, (_row, r) =>
    Array.from({ length: cols }, (_cell, c) =>
      same(prev, [r, c]) ? 1 : same(cur, [r, c]) ? 2 : 0,
    ),
  );

// The solution, instrumented only enough to draw it: the step, which walls it met, the step after bouncing.
function nextOf(rows: number, cols: number, prev: Pos, cur: Pos) {
  const dr0 = cur[0] - prev[0];
  const dc0 = cur[1] - prev[1];
  const vHit = cur[0] + dr0 < 0 || cur[0] + dr0 >= rows;
  const hHit = cur[1] + dc0 < 0 || cur[1] + dc0 >= cols;
  const dr = vHit ? -dr0 : dr0;
  const dc = hHit ? -dc0 : dc0;
  return { dr0, dc0, dr, dc, vHit, hHit, next: [cur[0] + dr, cur[1] + dc] as Pos };
}
const wallsOf = (n: ReturnType<typeof nextOf>) => ({
  top: n.vHit && n.dr0 < 0,
  bottom: n.vHit && n.dr0 > 0,
  left: n.hHit && n.dc0 < 0,
  right: n.hHit && n.dc0 > 0,
});
const ARROWS: Record<string, string> = {
  "-1,-1": "↖",
  "-1,0": "↑",
  "-1,1": "↗",
  "0,-1": "←",
  "0,1": "→",
  "1,-1": "↙",
  "1,0": "↓",
  "1,1": "↘",
};
const arrow = (dr: number, dc: number) => ARROWS[`${dr},${dc}`] ?? "·";

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .btj-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .btj-body { display:flex; gap:18px; flex-wrap:wrap; align-items:flex-start; }
    .btj-board { display:inline-grid; gap:4px; padding:6px; border:4px solid var(--border); border-radius:12px; background:var(--panel); }
    .btj-board.wt { border-top-color:var(--danger); } .btj-board.wb { border-bottom-color:var(--danger); }
    .btj-board.wl { border-left-color:var(--danger); } .btj-board.wr { border-right-color:var(--danger); }
    .btj-c { width:52px; height:52px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1px; border-radius:8px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); cursor:pointer; font:700 16px var(--mono); padding:0; }
    .btj-c:hover { border-color:var(--accent); }
    .btj-c small { font:700 10px var(--mono); letter-spacing:.04em; }
    .btj-c.p1 { color:var(--text); border-style:dashed; border-color:var(--muted); }
    .btj-c.p2 { background:var(--accent); border-color:var(--accent); color:var(--bg); }
    .btj-c.nx { background:var(--good); border-color:var(--good); color:var(--bg); }
    .btj-c.p2.nx { background:var(--good); }
    .btj-side { display:flex; flex-direction:column; gap:7px; font:12.5px var(--mono); color:var(--muted); min-width:220px; }
    .btj-side div { padding:5px 10px; border:1px solid var(--border); border-radius:7px; background:var(--panel-2); }
    .btj-side b { color:var(--text); }
    .btj-side .hit b { color:var(--danger); }
    .btj-chip { white-space:pre; }
    .btj-num { width:56px; }
  `,
    ),
  );
}

type View = { R: number; C: number; prev: Pos | null; cur: Pos | null; place: 1 | 2 };
type Res = ReturnType<typeof nextOf>;

// The badge line: the answer (checked against the grader's when the board is an official case) or why there is none.
function resultLine(v: View, res: Res | null) {
  const line = el("div", "result-line");
  if (res && v.prev && v.cur) {
    const want = WANT.get(keyOf({ rows: v.R, cols: v.C, prev: v.prev, cur: v.cur }));
    const ok = want === undefined || same(want, res.next);
    line.append(
      el(
        "span",
        `badge ${ok ? "ok" : "no"}`,
        `getNextLocation(${v.R}×${v.C} matrix) → ${show(res.next)}`,
      ),
    );
    if (want !== undefined)
      line.append(el("span", "more", "matches freeCodeCamp's expected output"));
    return line;
  }
  const why =
    v.prev && v.cur
      ? "the 1 must touch the 2 (next to it or diagonal): the ball moves one cell at a time"
      : "place both a 1 and a 2";
  line.append(el("span", "badge no", why));
  return line;
}

// The right-hand readout: the heading, where it would land, which wall it meets, where it goes.
function sideOf(v: View, res: Res | null) {
  const side = el("div", "btj-side");
  if (!res || !v.cur) return side;
  const w = wallsOf(res);
  const hit = res.vHit || res.hHit;
  side.append(
    el(
      "div",
      null,
      `heading <b>${arrow(res.dr0, res.dc0)}</b> (dr ${res.dr0}, dc ${res.dc0}) = 2 − 1`,
    ),
    el(
      "div",
      hit ? "hit" : "",
      `would land on <b>${show([v.cur[0] + res.dr0, v.cur[1] + res.dc0])}</b>${hit ? ", off the grid" : ", inside"}`,
    ),
  );
  if (hit) {
    const vert = w.top ? "top" : w.bottom ? "bottom" : "";
    const horiz = w.left ? "left" : w.right ? "right" : "";
    side.append(
      el(
        "div",
        "hit",
        `${vert}${vert && horiz ? " + " : ""}${horiz} wall → now heading <b>${arrow(res.dr, res.dc)}</b>`,
      ),
    );
  }
  side.append(el("div", null, `next = 2 + step = <b>${show(res.next)}</b>`));
  return side;
}

// The board: one button per cell showing its value; `onCell` places the chosen marker there.
function boardOf(v: View, res: Res | null, onCell: (r: number, c: number) => void) {
  const w = res ? wallsOf(res) : null;
  const board = el(
    "div",
    "btj-board" +
      (w?.top ? " wt" : "") +
      (w?.bottom ? " wb" : "") +
      (w?.left ? " wl" : "") +
      (w?.right ? " wr" : ""),
  );
  board.style.gridTemplateColumns = `repeat(${v.C}, 52px)`;
  const m = matrixOf(v.R, v.C, v.prev, v.cur);
  m.forEach((row, r) => {
    row.forEach((val, c) => {
      const isNext = res !== null && same(res.next, [r, c]);
      const cls = (val === 1 ? " p1" : val === 2 ? " p2" : "") + (isNext ? " nx" : "");
      const sub = isNext ? "next" : val === 1 ? "prev" : val === 2 ? "ball" : "";
      const cell = el("button", `btj-c${cls}`, `${val}<small>${sub}</small>`);
      cell.setAttribute("aria-label", `row ${r}, column ${c}`);
      cell.addEventListener("click", () => {
        onCell(r, c);
      });
      board.append(cell);
    });
  });
  return board;
}

// Place the marker the mode chip has chosen, then flip the mode. A cell holds one marker, so the other one yields.
function placeMarker(v: View, r: number, c: number) {
  const p: Pos = [r, c];
  if (v.place === 1) {
    v.prev = p;
    if (same(v.cur, p)) v.cur = null;
    v.place = 2;
  } else {
    v.cur = p;
    if (same(v.prev, p)) v.prev = null;
    v.place = 1;
  }
}

function mount(host: HTMLElement) {
  ensureStyle();
  const start = must(CASES[0]);
  const v: View = { R: start.rows, C: start.cols, prev: start.prev, cur: start.cur, place: 1 };

  const ctl = el("div", "controls");
  const rIn = el("input", "btj-num");
  const cIn = el("input", "btj-num");
  for (const inp of [rIn, cIn]) {
    inp.type = "number";
    inp.min = "2";
    inp.max = "7";
  }
  ctl.append(el("span", "ctl-label", "rows ="), rIn, el("span", "ctl-label", "cols ="), cIn);

  // Chips come off CASES, so a case added there can never go unreachable here.
  const pre = el("div", "controls");
  CASES.forEach((cs, i) => {
    const b = el("button", "chip btj-chip", `${i + 1} · ${cs.label}`);
    b.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    b.addEventListener("click", () => {
      Object.assign(v, { R: cs.rows, C: cs.cols, prev: cs.prev, cur: cs.cur, place: 1 });
      render();
    });
    pre.append(b);
  });

  const mode = el("div", "controls");
  mode.append(el("span", "ctl-label", "click a cell to place"));
  const modeChips = ([1, 2] as const).map((m) => {
    const b = el("button", "chip", m === 1 ? "1 · previous" : "2 · current");
    b.addEventListener("click", () => {
      v.place = m;
      render();
    });
    mode.append(b);
    return b;
  });

  const resize = () => {
    v.R = Math.min(7, Math.max(2, Math.floor(Number(rIn.value)) || v.R));
    v.C = Math.min(7, Math.max(2, Math.floor(Number(cIn.value)) || v.C));
    if (v.prev && (v.prev[0] >= v.R || v.prev[1] >= v.C)) v.prev = null;
    if (v.cur && (v.cur[0] >= v.R || v.cur[1] >= v.C)) v.cur = null;
    render();
  };
  rIn.addEventListener("change", resize);
  cIn.addEventListener("change", resize);

  const out = el("div");
  host.append(ctl, pre, mode, out);
  render();

  function render() {
    rIn.value = String(v.R);
    cIn.value = String(v.C);
    modeChips.forEach((b, i) => {
      b.classList.toggle("on", i + 1 === v.place);
    });
    const touching =
      v.prev !== null &&
      v.cur !== null &&
      Math.abs(v.cur[0] - v.prev[0]) <= 1 &&
      Math.abs(v.cur[1] - v.prev[1]) <= 1;
    const res = touching && v.prev && v.cur ? nextOf(v.R, v.C, v.prev, v.cur) : null;

    const body = el("div", "btj-body");
    body.append(
      boardOf(v, res, (r, c) => {
        placeMarker(v, r, c);
        render();
      }),
      sideOf(v, res),
    );
    const wrap = el("div", "btj-wrap");
    wrap.append(
      resultLine(v, res),
      body,
      el(
        "div",
        "muted",
        `Click a cell to place the marker chosen above (it alternates 1, 2, 1, ...). The red edge is the wall the ball meets.`,
      ),
      el("div", "note", noteFor(res)),
    );
    out.innerHTML = "";
    out.append(wrap);
  }
}

// What did THIS input exercise? Every branch names a different rule.
function noteFor(res: ReturnType<typeof nextOf> | null) {
  if (!res)
    return `The ball has to have a position (2) and a previous position (1) that touch. The direction is simply the 2's cell minus the 1's cell: without both, or with the two far apart, there is no single step to repeat.`;
  const w = wallsOf(res);
  if (res.vHit && res.hHit)
    return `<b>Corner.</b> Both the row and the column would leave the grid, so both components flip: the ball comes back along the diagonal it arrived on, to <b>${show(res.next)}</b>. Nothing special is coded for corners; two independent checks that both fire.`;
  if (res.vHit && res.dc0 === 0)
    return `The ball heads straight ${w.top ? "up" : "down"} into the ${w.top ? "top" : "bottom"} wall, so the vertical step flips and it returns the way it came, to <b>${show(res.next)}</b>. The horizontal step is 0 and nothing there can hit a wall.`;
  if (res.hHit && res.dr0 === 0)
    return `The ball heads straight ${w.left ? "left" : "right"} into the ${w.left ? "left" : "right"} wall, so the horizontal step flips and it returns the way it came, to <b>${show(res.next)}</b>.`;
  if (res.vHit)
    return `The <b>${w.top ? "top" : "bottom"}</b> wall flips the <b>vertical</b> step only: the ball keeps its horizontal direction (dc stays ${res.dc}) and reflects off the wall, landing on <b>${show(res.next)}</b>.`;
  if (res.hHit)
    return `The <b>${w.left ? "left" : "right"}</b> wall flips the <b>horizontal</b> step only: the ball keeps its vertical direction (dr stays ${res.dr}) and reflects off the wall, landing on <b>${show(res.next)}</b>.`;
  return `No wall in the way: the cell after the 2 in the same direction is inside the grid, so the ball simply continues to <b>${show(res.next)}</b>. Try the walls: put the 2 on an edge and the 1 just behind it.`;
}

// ── STEP — find the two marks, derive the step, flip what would leave ────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">getNextLocation</span>(<span class="tok" data-t="arg">matrix</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">let</span> <span class="tok" data-t="init">prev = [0, 0], cur = [0, 0]</span>;`,
  },
  {
    ln: 3,
    html: `  <span class="k">for</span> (<span class="k">const</span> [<span class="tok" data-t="r">r</span>, row] <span class="k">of</span> matrix.<span class="fn">entries</span>()) {`,
  },
  {
    ln: 4,
    html: `    <span class="k">for</span> (<span class="k">const</span> [<span class="tok" data-t="c">c</span>, v] <span class="k">of</span> row.<span class="fn">entries</span>()) {`,
  },
  {
    ln: 5,
    html: `      <span class="k">if</span> (<span class="tok" data-t="is1">v === 1</span>) <span class="tok" data-t="setprev">prev = [r, c]</span>;`,
  },
  {
    ln: 6,
    html: `      <span class="k">if</span> (<span class="tok" data-t="is2">v === 2</span>) <span class="tok" data-t="setcur">cur = [r, c]</span>;`,
  },
  { ln: 7, html: `    }` },
  { ln: 8, html: `  }` },
  {
    ln: 9,
    html: `  <span class="k">const</span> <span class="tok" data-t="size">rows = matrix.length, cols = matrix[0]?.length ?? 0</span>;`,
  },
  {
    ln: 10,
    html: `  <span class="k">let</span> <span class="tok" data-t="dr">dr = cur[0] - prev[0]</span>;`,
  },
  {
    ln: 11,
    html: `  <span class="k">let</span> <span class="tok" data-t="dc">dc = cur[1] - prev[1]</span>;`,
  },
  {
    ln: 12,
    html: `  <span class="k">if</span> (<span class="tok" data-t="vwall">cur[0] + dr &lt; 0 || cur[0] + dr &gt;= rows</span>) <span class="tok" data-t="flipv">dr = -dr</span>;`,
  },
  {
    ln: 13,
    html: `  <span class="k">if</span> (<span class="tok" data-t="hwall">cur[1] + dc &lt; 0 || cur[1] + dc &gt;= cols</span>) <span class="tok" data-t="fliph">dc = -dc</span>;`,
  },
  {
    ln: 14,
    html: `  <span class="k">return</span> <span class="tok" data-t="ret">[cur[0] + dr, cur[1] + dc]</span>;`,
  },
  { ln: 15, html: `}` },
];

// Lines 10 and 11: one axis of the step, as the 2's cell minus the 1's cell.
function stepNote(name: "dr" | "dc", d: number, now: number, was: number) {
  const row = name === "dr";
  const way =
    d === 0
      ? `no ${row ? "vertical" : "horizontal"} movement`
      : `the ball is going ${row ? (d > 0 ? "down" : "up") : d > 0 ? "right" : "left"}`;
  return `<code class='inl'>${name}</code> = ${now} − ${was} = <b>${d}</b>: ${way}. The step is simply the 2's cell minus the 1's cell.`;
}

// Lines 12 and 13: does this axis of cur + step leave the grid, and if so which wall flips it.
function wallNote(
  axis: "row" | "col",
  at: number,
  d0: number,
  d: number,
  size: number,
  hit: boolean,
  corner: boolean,
) {
  const row = axis === "row";
  const name = row ? "dr" : "dc";
  const sum = `<b>${at} + ${d0} = ${at + d0}</b>`;
  if (!hit)
    return `${sum} is inside ${row ? "rows" : "columns"} 0 to ${size - 1}, so there is no ${row ? "top or bottom" : "left or right"} wall in the way and <code class='inl'>${name}</code> stays <b>${d0}</b>.`;
  const wall = row ? (d0 < 0 ? "top" : "bottom") : d0 < 0 ? "left" : "right";
  return `${sum} is off the grid (${row ? "rows" : "columns"} run 0 to ${size - 1}): the ball meets the <b>${wall}</b> wall. Only the ${row ? "vertical" : "horizontal"} step flips: <code class='inl'>${name}</code> becomes <b>${d}</b>. ${corner ? "Both flipped, so this was a <b>corner</b>." : ""}`;
}

function trace(n: number): DbgStep[] {
  const cs = must(CASES[n - 1] ?? CASES[0]);
  const { rows, cols } = cs;
  const m = matrixOf(rows, cols, cs.prev, cs.cur);
  const steps: DbgStep[] = [];
  const res = nextOf(rows, cols, cs.prev, cs.cur);
  let prev: Pos = [0, 0],
    cur: Pos = [0, 0];
  let loop: Pos | null = null;
  let dr: number | null = null,
    dc: number | null = null;
  let sized = false;

  const S = (
    line: number,
    note: string,
    x: {
      focus?: string | undefined;
      changed?: string[] | undefined;
      eval?: { expr: string; val: boolean } | undefined;
      done?: boolean | undefined;
      result?: string | undefined;
      ret?: { value: string } | undefined;
    } = {},
  ) => {
    const vars: Record<string, unknown> = {};
    if (line >= 2) {
      vars["prev"] = show(prev); // `let prev, cur` is line 2
      vars["cur"] = show(cur);
    }
    if (loop) {
      vars["r"] = loop[0]; // the loop counters exist only while the loops run
      if (line >= 4) vars["c"] = loop[1];
    }
    if (sized) {
      vars["rows"] = rows; // `const rows, cols` is line 9
      vars["cols"] = cols;
    }
    if (dr !== null) vars["dr"] = dr; // `let dr` is line 10
    if (dc !== null) vars["dc"] = dc; // `let dc` is line 11
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.result,
      frames: [
        {
          title: `getNextLocation(${rows}×${cols})`,
          vars,
          changed: x.changed ?? [],
          structs: [{ label: "matrix", items: m.map((r) => `[${r.join(",")}]`) }],
          ret: x.ret,
        },
      ],
    });
  };

  S(
    1,
    `A grid with a <b>1</b> (where the ball was) and a <b>2</b> (where it is now) goes in; the cell it will occupy next comes out. The ball is a straight-line mover, so everything follows from one fact: the step from the 1 to the 2 is its velocity, and it keeps it until a wall flips part of it.`,
    { focus: "arg" },
  );
  S(
    2,
    `Two placeholders for the marks. Both are overwritten below; the grids this is graded on always hold exactly one 1 and one 2.`,
    { focus: "init", changed: ["prev", "cur"] },
  );
  loop = [0, 0];
  S(
    3,
    `Scan the grid row by row for the two marks: <b>${rows}</b> rows of <b>${cols}</b> cells, so <b>${rows * cols}</b> cells in all. This trace stops only on the two cells that matter; every other cell holds a 0 and does nothing.`,
    { focus: "r" },
  );
  const found: ["prev" | "cur", Pos][] = [];
  m.forEach((row, r) => {
    row.forEach((v, c) => {
      if (v === 1) found.push(["prev", [r, c]]);
      if (v === 2) found.push(["cur", [r, c]]);
    });
  });
  for (const [kind, p] of found) {
    loop = p;
    if (kind === "prev") {
      prev = p;
      S(
        5,
        `Cell <b>${show(p)}</b> holds a <b>1</b>: this is where the ball <i>was</i>, so <code class='inl'>prev</code> becomes ${show(p)}. Cell ${p[0] * cols + p[1] + 1} of ${rows * cols} in scan order.`,
        { focus: "setprev", changed: ["prev", "r", "c"] },
      );
    } else {
      cur = p;
      S(
        6,
        `Cell <b>${show(p)}</b> holds a <b>2</b>: this is where the ball <i>is</i>, so <code class='inl'>cur</code> becomes ${show(p)}. Cell ${p[0] * cols + p[1] + 1} of ${rows * cols} in scan order.`,
        { focus: "setcur", changed: ["cur", "r", "c"] },
      );
    }
  }
  loop = null;
  sized = true;
  S(
    9,
    `The scan is over. Row count and column count are read once: the walls sit at row <b>0</b> and <b>${rows - 1}</b>, and column <b>0</b> and <b>${cols - 1}</b>. Rows and columns are separate numbers, which is why a grid that is not square needs both.`,
    { focus: "size", changed: ["rows", "cols"] },
  );
  dr = res.dr0;
  S(10, stepNote("dr", res.dr0, cur[0], prev[0]), { focus: "dr", changed: ["dr"] });
  dc = res.dc0;
  S(
    11,
    `${stepNote("dc", res.dc0, cur[1], prev[1])} Together with dr the heading is <b>${arrow(res.dr0, res.dc0)}</b>.`,
    { focus: "dc", changed: ["dc"] },
  );
  dr = res.dr; // the flip, if any, happens on line 12 itself
  S(12, wallNote("row", cur[0], res.dr0, res.dr, rows, res.vHit, false), {
    focus: res.vHit ? "flipv" : "vwall",
    changed: res.vHit ? ["dr"] : [],
    eval: { expr: `${cur[0]} + ${res.dr0} is outside 0..${rows - 1}`, val: res.vHit },
  });
  dc = res.dc; // the flip, if any, happens on line 13 itself
  S(13, wallNote("col", cur[1], res.dc0, res.dc, cols, res.hHit, res.vHit), {
    focus: res.hHit ? "fliph" : "hwall",
    changed: res.hHit ? ["dc"] : [],
    eval: { expr: `${cur[1]} + ${res.dc0} is outside 0..${cols - 1}`, val: res.hHit },
  });
  S(
    14,
    `<b>Return ${show(res.next)}.</b> The next cell is the 2's cell plus the (possibly flipped) step: [${cur[0]} + ${res.dr}, ${cur[1]} + ${res.dc}]. ${res.vHit || res.hHit ? "Because a flip reverses a step of 1, it always lands back inside the grid." : "No wall was involved, so this is the straight-line continuation."}`,
    { focus: "ret", done: true, result: show(res.next), ret: { value: show(res.next) } },
  );
  return steps;
}

export default {
  n: 111,
  id: "ball-trajectory",
  title: "Ball Trajectory",
  dates: ["2025-11-29"],
  statement: `Inspired by Pong (released November 29, 1972). Given a matrix (array of arrays) holding the ball's current location (<code class="inl">2</code>) and its previous location (<code class="inl">1</code>), return the matrix indices <code class="inl">[row, col]</code> of the ball's <b>next</b> location. The ball moves in a straight line, in the direction it moved from the 1 to the 2. The edges of the matrix are walls: a top or bottom wall reverses the vertical direction, a left or right wall reverses the horizontal one, and a corner reverses both. <span class="rule">Example: <code class="inl">getNextLocation([[0,0,0,0], [0,0,0,0], [0,1,2,0], [0,0,0,0]])</code> → <code class="inl">[2, 3]</code>. The ball moved one cell right, so it goes one more cell right.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(rows × cols) — one scan",
      approach: `Find the 1 and the 2 with a scan, take the step <code class='inl'>cur − prev</code>, and add it to the 2's cell. The only wrinkle is the wall: if <code class='inl'>cur + step</code> would leave the grid in a direction, flip that direction's step, and only that one. Rows and columns are independent, so a top or bottom wall touches <code class='inl'>dr</code> alone, a left or right wall touches <code class='inl'>dc</code> alone, and a corner is just both checks firing, with no special case. Click cells to place the 1 and the 2 yourself: the board lights the wall red. 1 to 5 are freeCodeCamp's: 1 and 2 meet no wall, 3 is the top wall, 4 the left, 5 a corner. 6 to 8 are ours: the right wall on a 3×5 grid (columns are not rows), the bottom wall, and a ball going straight into a wall, which returns the way it came.`,
      code: `// The step is the 2's cell minus the 1's cell. Add it to the 2's cell; if that would leave
// the grid, flip the offending component of the step first. Rows and columns flip independently,
// so a corner is simply both flips.
function getNextLocation(matrix: number[][]): [number, number] {
  let prev: [number, number] = [0, 0], cur: [number, number] = [0, 0];
  for (const [r, row] of matrix.entries()) {
    for (const [c, v] of row.entries()) {
      if (v === 1) prev = [r, c];
      if (v === 2) cur = [r, c];
    }
  }
  const rows = matrix.length, cols = matrix[0]?.length ?? 0;
  let dr = cur[0] - prev[0];
  let dc = cur[1] - prev[1];
  if (cur[0] + dr < 0 || cur[0] + dr >= rows) dr = -dr;
  if (cur[1] + dc < 0 || cur[1] + dc >= cols) dc = -dc;
  return [cur[0] + dr, cur[1] + dc];
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `The scan, the step and the two wall checks, one line at a time. <b>3 · top wall</b> (official) is the clearest: line 12 sees <code class='inl'>0 + -1 = -1</code> fall off the top and flips <code class='inl'>dr</code> alone, while line 13 leaves <code class='inl'>dc</code> be. <b>5 · corner</b> fires both checks on the same trace. <b>6 · right wall, 3×5</b> shows why the column check reads <code class='inl'>cols</code> and not <code class='inl'>rows</code>. Pick a case, hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            label: "case =",
            value: 3,
            min: 1,
            max: CASES.length,
            presets: CASES.map((_, i) => i + 1),
            hint: `1–${CASES.length}: ${CASES.map((c, i) => `${i + 1} ${c.label}`).join(" · ")}`,
          },
        }),
    },
  ],
} satisfies Challenge;
