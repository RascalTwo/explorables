// #87 · Matrix Builder — fill() copies one reference, so every row needs its own array.
// The grid is rows arrays of cols zeros. Writing it is easy; the trap is that the shortest spelling lies:
//   Array(rows).fill(Array(cols).fill(0))
// evaluates Array(cols).fill(0) ONCE and fills every slot with that same array, so m[0] === m[1].
// Every official assertion is deepEqual, which compares contents and cannot see identity, so the shortcut
// passes all four tests and then breaks on first use: m[0][1] = 5 changes column 1 of every row.
// The fix is one fresh array per row: Array.from({ length: rows }, () => Array(cols).fill(0)).
// The arrow runs once per row, which is exactly what fill() does not do.
// ONE approach, deliberately. A nested loop that pushes a new row each pass is the same idea spelled out
// (the step-through below is that loop), and nothing on screen differs in cost (CONTRIBUTING Tier 3 §1-§3).
// The shortcut is NOT a variant: it is not a different strategy, it is a bug the grader happens to miss, so
// it is shown only as the red grid in the demo, built live next to the real one and fed the same clicks.
import { el, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep, DbgStruct } from "./lib/shared.js";
import { must } from "@viz/kit";

// The 4 official freeCodeCamp cases in the grader's order, then two of ours.
//   1 2x3   the first example in the statement
//   2 3x2   rows and columns swapped: the two arguments are not interchangeable
//   3 4x3   more rows than columns
//   4 9x1   a single column, nine rows
//   5 1x4   ours: ONE row. The shortcut and the real thing are indistinguishable here, because with a
//           single row there is no second slot to alias. Click a cell on 2x3 and then on this one.
//   6 3x0   ours: no columns. Each row is an empty array, not a missing row, and there is nothing to click.
const CASES: { rows: number; cols: number; want?: string }[] = [
  { rows: 2, cols: 3, want: "[[0,0,0],[0,0,0]]" },
  { rows: 3, cols: 2, want: "[[0,0],[0,0],[0,0]]" },
  { rows: 4, cols: 3, want: "[[0,0,0],[0,0,0],[0,0,0],[0,0,0]]" },
  { rows: 9, cols: 1, want: "[[0],[0],[0],[0],[0],[0],[0],[0],[0]]" },
  { rows: 1, cols: 4 },
  { rows: 3, cols: 0 },
];
const OFFICIAL = 4; // CASES[0..3] are freeCodeCamp's; the rest are ours.
const DIM_MAX = 10;

const clamp = (v: number) => Math.max(0, Math.min(DIM_MAX, Math.floor(v) || 0));
const zeros = (n: number) => Array.from({ length: n }, () => 0);
const buildMatrix = (rows: number, cols: number) => Array.from({ length: rows }, () => zeros(cols));
// The tempting one-liner, built only so the demo can show what it does.
const shortcut = (rows: number, cols: number) =>
  Array.from(
    { length: rows },
    (
      (row) => () =>
        row
    )(zeros(cols)),
  );
const flat = (m: number[][]) => JSON.stringify(m);
const toggle = (m: number[][], r: number, c: number) => {
  const row = must(m[r]);
  row[c] = row[c] ? 0 : 1;
};
const show = (m: number[][]) => "[" + m.map((r) => "[" + r.join(", ") + "]").join(", ") + "]";

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .mb-wrap { display:flex; flex-wrap:wrap; gap:22px; margin:12px 0 4px; }
    .mb-col { display:flex; flex-direction:column; gap:6px; }
    .mb-h { font:600 12px var(--mono); color:var(--muted); }
    .mb-h.hot { color:var(--danger); }
    .mb-grid { display:flex; flex-direction:column; gap:4px; }
    .mb-row { display:flex; gap:4px; }
    .mb-cell { font:700 14px var(--mono); width:34px; height:30px; display:flex; align-items:center; justify-content:center; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); cursor:pointer; user-select:none; }
    .mb-cell.on { border-color:var(--good); color:var(--good); }
    .mb-cell.ghost { border-color:var(--danger); color:var(--danger); }
    .mb-empty { font:12px var(--mono); color:var(--muted); padding:5px 8px; border:1px dashed var(--border); border-radius:7px; }
    .mb-r { font:12px var(--mono); color:var(--muted); margin-top:6px; }
    .mb-r b { color:var(--text); }
    .mb-r.hot, .mb-r.hot b { color:var(--danger); }
  `,
    ),
  );
}

function mount(host: HTMLElement) {
  ensureStyle();
  let rows = must(CASES[0]).rows;
  let cols = must(CASES[0]).cols;
  let clicks: [number, number][] = [];

  const ctl = el("div", "controls");
  const rIn = el("input");
  const cIn = el("input");
  for (const inp of [rIn, cIn]) {
    inp.type = "number";
    inp.min = "0";
    inp.max = String(DIM_MAX);
  }
  rIn.value = String(rows);
  cIn.value = String(cols);
  ctl.append(el("span", "ctl-label", "rows ="), rIn, el("span", "ctl-label", "cols ="), cIn);
  const pre = el("div", "controls");
  CASES.forEach((cs, i) => {
    const b = el("button", "chip", `${cs.rows}×${cs.cols}`);
    b.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    b.addEventListener("click", () => {
      rIn.value = String(cs.rows);
      cIn.value = String(cs.cols);
      reset();
    });
    pre.append(b);
  });
  const out = el("div");
  host.append(ctl, pre, out);
  rIn.addEventListener("input", reset);
  cIn.addEventListener("input", reset);
  reset();

  function reset() {
    rows = clamp(Number(rIn.value));
    cols = clamp(Number(cIn.value));
    clicks = [];
    render();
  }

  function render() {
    const good = buildMatrix(rows, cols);
    const bad = shortcut(rows, cols);
    const before = flat(good) === flat(bad);
    // Each click toggles one cell in BOTH matrices, so the pair always gets identical input.
    for (const [r, c] of clicks) {
      toggle(good, r, c);
      toggle(bad, r, c);
    }
    const wrong = flat(good) !== flat(bad);
    out.innerHTML = "";

    const idx = CASES.findIndex((cs) => cs.rows === rows && cs.cols === cols);
    const want = idx >= 0 && idx < OFFICIAL ? must(CASES[idx]).want : undefined;
    const fresh = buildMatrix(rows, cols);
    const line = el("div", "result-line");
    const shown = show(fresh);
    line.append(
      el(
        "span",
        `badge ${want === undefined || flat(fresh) === want ? "ok" : "no"}`,
        `buildMatrix(${rows}, ${cols}) → ${shown.length > 70 ? `${rows} rows of ${cols} zeros` : shown}`,
      ),
    );
    if (want !== undefined)
      line.append(el("span", "more", "matches freeCodeCamp's expected output"));
    out.append(line);

    const wrap = el("div", "mb-wrap");
    const side = (title: string, hot: boolean, m: number[][], ref: number[][]) => {
      const col = el("div", "mb-col");
      col.append(el("div", `mb-h${hot ? " hot" : ""}`, title));
      const g = el("div", "mb-grid");
      if (rows === 0 || cols === 0)
        g.append(
          el("div", "mb-empty", rows === 0 ? "[]  (no rows)" : `${rows} rows, each []  (no cells)`),
        );
      m.forEach((rowArr, r) => {
        if (cols === 0) return;
        const rowEl = el("div", "mb-row");
        rowArr.forEach((v, c) => {
          const cls = v !== must(ref[r])[c] ? " ghost" : v ? " on" : "";
          const cell = el("div", `mb-cell${cls}`, String(v));
          cell.title = `click to set m[${r}][${c}]`;
          cell.addEventListener("click", () => {
            clicks.push([r, c]);
            render();
          });
          rowEl.append(cell);
        });
        g.append(rowEl);
      });
      col.append(g);
      return col;
    };
    wrap.append(
      side("a fresh array per row (the solution)", false, good, good),
      side("Array(rows).fill(Array(cols).fill(0))", wrong, bad, good),
    );
    out.append(wrap);

    const sameRef = rows > 1 && bad[0] === bad[1];
    out.append(
      el(
        "div",
        `mb-r${sameRef ? " hot" : ""}`,
        `rows share one array? solution <b>${rows > 1 ? String(good[0] === good[1]) : "n/a"}</b> · shortcut <b>${rows > 1 ? String(sameRef) : "n/a"}</b>${rows > 1 ? " (m[0] === m[1])" : " (one row, nothing to alias)"}`,
      ),
    );

    let msg: string;
    if (rows === 0 || cols === 0)
      msg = `No cells to click: ${rows === 0 ? "zero rows is just <code class='inl'>[]</code>" : "each of the rows is an empty array, and the rows are still all there"}. Try a size with both above 0.`;
    else if (clicks.length === 0)
      msg = `Right now the two grids are ${before ? "<b>deepEqual</b>" : "different"}, and deepEqual is all the official tests check, so the shortcut passes them. Click any cell to write to it and watch the right-hand grid.`;
    else if (rows === 1)
      msg = `Only one row, so only one array: the shortcut behaves. Alias bugs need at least two rows to show. Pick a taller size and click again.`;
    else {
      const [r, c] = must(clicks.at(-1));
      msg = `You set <code class='inl'>m[${r}][${c}]</code>. In the shortcut all ${rows} rows are the <i>same</i> array, so column ${c} changed in every row (red = a cell that differs from the solution). The solution's rows are separate arrays, so only that one cell moved.`;
    }
    out.append(el("div", "note", msg));
  }
}

// ── STEP — build the matrix one row at a time ────────────────────────────────
// The loop version of Array.from({ length: rows }, () => ...): line 4 is the arrow function's body.
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">buildMatrix</span>(<span class="tok" data-t="arg">rows, cols</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> <span class="tok" data-t="matrix">matrix = []</span>;`,
  },
  {
    ln: 3,
    html: `  <span class="k">for</span> (<span class="k">let</span> <span class="tok" data-t="rcond">r = 0; r &lt; rows</span>; r++) {`,
  },
  {
    ln: 4,
    html: `    <span class="k">const</span> <span class="tok" data-t="row">row = []</span>;`,
  },
  {
    ln: 5,
    html: `    <span class="k">for</span> (<span class="k">let</span> <span class="tok" data-t="ccond">c = 0; c &lt; cols</span>; c++) {`,
  },
  {
    ln: 6,
    html: `      <span class="tok" data-t="zero">row.<span class="fn">push</span>(0)</span>;`,
  },
  { ln: 7, html: `    }` },
  {
    ln: 8,
    html: `    <span class="tok" data-t="add">matrix.<span class="fn">push</span>(row)</span>;`,
  },
  { ln: 9, html: `  }` },
  { ln: 10, html: `  <span class="k">return</span> <span class="tok" data-t="ret">matrix</span>;` },
  { ln: 11, html: `}` },
];

function trace(idx: number) {
  const cs = must(CASES[Math.max(1, Math.min(CASES.length, Math.floor(idx))) - 1]);
  const { rows, cols } = cs;
  const steps: DbgStep[] = [];
  const matrix: number[][] = [];
  let row: number[] = [];
  let r = 0;
  let c = 0;
  const S = (
    line: number,
    note: string,
    x: {
      focus?: string;
      changed?: string[];
      eval?: { expr: string; val: boolean };
      done?: boolean;
    } = {},
  ) => {
    // A name appears in the panel only once the line that declares it has run, and goes when its block ends.
    const vars: Record<string, unknown> = { rows, cols };
    if (line >= 2)
      vars["matrix"] =
        matrix.length === 0 ? "[]" : `[${matrix.length} row${matrix.length === 1 ? "" : "s"}]`;
    if (line >= 3 && line <= 8) vars["r"] = r; // loop index: scoped to the outer for
    if (line >= 4 && line <= 8)
      vars["row"] = row.length === 0 ? "[]" : `[${row.length} zero${row.length === 1 ? "" : "s"}]`;
    if (line >= 5 && line <= 7) vars["c"] = c; // inner loop index
    const structs: DbgStruct[] = [];
    if (line >= 2)
      structs.push({
        label: "matrix",
        items: matrix.map((m) => "[" + m.join(", ") + "]"),
        newest: line === 8,
      });
    if (line >= 4 && line <= 8)
      structs.push({ label: "row", items: row.slice(), newest: line === 6 });
    const result = show(matrix);
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? result : undefined,
      frames: [
        {
          title: `buildMatrix(${rows}, ${cols})`,
          vars,
          changed: x.changed ?? [],
          structs,
          ret: x.done ? { value: result } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `Build ${rows} row${rows === 1 ? "" : "s"} of ${cols} zero${cols === 1 ? "" : "s"}. The grid is an array whose every element is itself an array, and the two sizes are not interchangeable: <b>rows</b> counts the outer array, <b>cols</b> the inner ones.`,
    { focus: "arg" },
  );
  S(
    2,
    `<code class='inl'>matrix</code> starts empty. It will hold the rows; the zeros live inside the rows, not here.`,
    {
      focus: "matrix",
      changed: ["matrix"],
    },
  );
  for (r = 0; r < rows; r++) {
    S(3, `Row <b>${r}</b> of ${rows} still has to be built, so go round again.`, {
      focus: "rcond",
      changed: ["r"],
      eval: { expr: `${r} < ${rows}`, val: true },
    });
    row = [];
    S(
      4,
      r === 0
        ? `A brand-new empty array for this row. This line is the whole point: it sits <i>inside</i> the loop, so it runs once per row and every row gets its own array. Make it once outside the loop, or fill the outer array from a single inner one, and all rows become one array seen ${rows} times.`
        : `Another new, empty <code class='inl'>row</code>, separate from the ${r} already in <code class='inl'>matrix</code>. Writing into this one cannot touch them.`,
      { focus: "row", changed: ["row"] },
    );
    for (c = 0; c < cols; c++) {
      S(5, `Column <b>${c}</b> of ${cols} is still missing from this row.`, {
        focus: "ccond",
        changed: ["c"],
        eval: { expr: `${c} < ${cols}`, val: true },
      });
      row.push(0);
      S(
        6,
        `Append a <b>0</b>. <code class='inl'>row</code> now has ${row.length} cell${row.length === 1 ? "" : "s"}.`,
        {
          focus: "zero",
          changed: ["row"],
        },
      );
    }
    S(
      5,
      cols === 0
        ? `<b>c = 0</b> is not below <b>cols = 0</b>, so there is nothing to append. This row stays <code class='inl'>[]</code> but it is still a row.`
        : `<b>c = ${c}</b> has reached <b>cols</b>, so this row is full.`,
      { focus: "ccond", changed: ["c"], eval: { expr: `${c} < ${cols}`, val: false } },
    );
    matrix.push(row);
    S(
      8,
      `Push this very array into <code class='inl'>matrix</code> as row <b>${r}</b>. The next pass creates a different array on line 4, which is what keeps rows from sharing cells.`,
      { focus: "add", changed: ["matrix"] },
    );
  }
  S(3, `<b>r = ${r}</b> has reached <b>rows</b>, so every row has been built and pushed.`, {
    focus: "rcond",
    changed: ["r"],
    eval: { expr: `${r} < ${rows}`, val: false },
  });
  S(
    10,
    `<b>Return</b> <b>${show(matrix)}</b>. ${rows > 1 ? `The ${rows} rows are ${rows} distinct arrays that happen to hold equal contents.` : "One row, so aliasing could not have shown up here."}`,
    { focus: "ret", done: true },
  );
  return steps;
}

export default {
  n: 87,
  id: "matrix-builder",
  title: "Matrix Builder",
  dates: ["2025-11-05"],
  statement: `Given two integers (a number of rows and a number of columns), return a matrix (an array of arrays) filled with zeros (<code class="inl">0</code>) of the given size. <span class="rule">Example: <code class="inl">buildMatrix(2, 3)</code> → <code class="inl">[[0, 0, 0], [0, 0, 0]]</code>.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(rows × cols)",
      approach: `Create the outer array of <code class='inl'>rows</code> slots and build each row with its own call to <code class='inl'>Array(cols).fill(0)</code>. The arrow function given to <code class='inl'>Array.from</code> runs once per row; that is the part that matters. The shorter <code class='inl'>Array(rows).fill(Array(cols).fill(0))</code> evaluates the inner array once and puts the same reference in every slot. It passes all four official tests (they use <code class='inl'>deepEqual</code>, which compares contents, not identity) and then fails on first use: write one cell and a whole column changes. The right-hand grid below builds that shortcut live so you can see it. Click any cell on 2×3 and watch it; 1×4 is ours and hides the problem, 3×0 is ours and has no cells. 2×3, 3×2, 4×3 and 9×1 are freeCodeCamp's.`,
      code: `// Array.from calls the arrow once per row, so each row is a separate array.
// (Array(rows).fill(Array(cols).fill(0)) would reuse ONE inner array for every row.)
function buildMatrix(rows: number, cols: number): number[][] {
  return Array.from({ length: rows }, () => Array<number>(cols).fill(0));
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `The same idea unrolled into two loops, so you can watch each row come into being. Line 4 creates <code class='inl'>row</code> inside the outer loop: new array every pass, then zeros are pushed in, then it is pushed into <code class='inl'>matrix</code>. Compare 2×3 with <b>3×0</b> (ours: the inner loop never runs but the rows still exist); 2×3, 3×2, 4×3 and 9×1 are freeCodeCamp's, 1×4 is ours. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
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
            hint:
              CASES.map((cs, i) => `${i + 1}=${cs.rows}×${cs.cols}`).join(" · ") +
              `; 1-${OFFICIAL} official`,
          },
        }),
    },
  ],
} satisfies Challenge;
