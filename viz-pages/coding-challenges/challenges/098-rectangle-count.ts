// #98 · Rectangle Count — a rectangle is two vertical and two horizontal lines: count pairs.
// A W×H board has W+1 vertical grid lines and H+1 horizontal ones. Any two of each fence in exactly one
// rectangle, and every rectangle is fenced by exactly one such choice, so the answer is C(W+1,2) × C(H+1,2).
// For 1×3 that is C(2,2) × C(4,2) = 1 × 6 = 6, the prompt's own example.
// Two approaches, each paired with its own line-by-line step-through debugger:
//   • BRUTE — count them one at a time: for every size w×h, for every spot it can sit, count++. The wasteful act is
//             spending one increment per rectangle to learn a number that is a product of two small ones. 12,540
//             increments for the official 11×19.
//   • OPT   — choose lines, don't place rectangles: width·(width+1)/2 times height·(height+1)/2. Three operations
//             for any board, 12,540 included.
// These are different mental models (enumerate the rectangles vs. count the ways to pick their edges), not one
// loop with a line changed. Both pass all 5 official tests, so the official set never tells them apart; the cost
// gap is ours to show. Honest size of the win: the brute is O(W²H²), but the demo caps the board at 20×20, where
// it is 44,100 increments and still instant, so this is a visible gap rather than a problem at this input size.
// Flip the Approach toggle on 11×19 to see 12,540 increments against 3 operations for the same answer.
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

// Demo input: any board from 1×1 to 20×20, written as width×height (a text field in the step-through).
//   1x3, 3x2, 1x2, 5x4, 11x19   the 5 official freeCodeCamp cases, in the grader's order
//   1x1                         ours: the smallest board, the only rectangle is the board itself
//   4x4                         ours: a square, where the two factors are equal (10 × 10)
const CASES: { w: number; h: number; want?: number }[] = [
  { w: 1, h: 3, want: 6 },
  { w: 3, h: 2, want: 18 },
  { w: 1, h: 2, want: 3 },
  { w: 5, h: 4, want: 150 },
  { w: 11, h: 19, want: 12540 },
  { w: 1, h: 1 },
  { w: 4, h: 4 },
];
const OFFICIAL = 5; // CASES[0..4] are freeCodeCamp's; the rest are ours.
const MAX = 20;
const FORMULA_OPS = 3; // two triangular numbers and one product
const FINE_LIMIT = 24; // up to this many rectangles the brute trace shows every count++
const fmt = (n: number) => n.toLocaleString("en-US");
const label = (w: number, h: number) => `${w}x${h}`;
const PRESETS = CASES.map((c) => label(c.w, c.h));
const wantOf = (w: number, h: number) =>
  CASES.slice(0, OFFICIAL).find((c) => c.w === w && c.h === h)?.want;

const tri = (n: number) => (n * (n + 1)) / 2;
const total = (w: number, h: number) => tri(w) * tri(h);

// The brute's loop structure, as data: one entry per (w, h) size, in the order the loops reach them.
function sizes(W: number, H: number) {
  const out: { w: number; h: number; nx: number; ny: number }[] = [];
  for (let w = 1; w <= W; w++)
    for (let h = 1; h <= H; h++) out.push({ w, h, nx: W - w + 1, ny: H - h + 1 });
  return out;
}

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .rc-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .rc-cap { font:12px var(--mono); color:var(--muted); }
    .rc-cap b { color:var(--text); }
    .rc-tab { display:grid; gap:2px; align-self:flex-start; }
    .rc-tab button { font:600 11px var(--mono); padding:4px 0; min-width:30px; border-radius:4px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); cursor:pointer; }
    .rc-tab button.on { border-color:var(--accent); color:var(--text); }
    .rc-tab .hd { font:10px var(--mono); color:var(--muted); text-align:center; padding:4px 0; }
    .rc-board { display:grid; gap:1px; align-self:flex-start; background:var(--border); border:1px solid var(--border); }
    .rc-board i { width:20px; height:20px; background:var(--panel-2); display:flex; align-items:center; justify-content:center; font:700 9px var(--mono); font-style:normal; color:var(--muted); }
    .rc-board i.org { background:color-mix(in srgb, var(--good) 22%, var(--panel-2)); color:var(--good); }
    .rc-board i.rect { background:color-mix(in srgb, var(--accent) 35%, var(--panel-2)); }
    .rc-svg { align-self:flex-start; max-width:100%; }
    .rc-svg .ln { stroke:var(--border); stroke-width:1.5; }
    .rc-svg .pk { stroke:var(--accent); stroke-width:2.5; }
    .rc-svg .fill { fill:color-mix(in srgb, var(--accent) 25%, transparent); }
    .rc-svg .hd { fill:var(--panel-2); stroke:var(--muted); stroke-width:1.5; cursor:pointer; }
    .rc-svg .hd.on { fill:var(--accent); stroke:var(--accent); }
    .rc-svg text { font:700 9px var(--mono); fill:var(--muted); pointer-events:none; text-anchor:middle; dominant-baseline:central; }
    .rc-svg .on + text { fill:var(--bg); }
    .rc-tabl { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:4px 16px; font:13px var(--mono); padding:8px 12px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); }
    .rc-tabl .k { color:var(--muted); }
    .rc-tabl .v { color:var(--text); text-align:right; }
    .rc-tabl .v.hit { color:var(--accent); font-weight:700; }
  `,
    ),
  );
}

// Width and height inputs plus a chip per case; `render` receives the board and fills `out`.
function controls(host: HTMLElement, render: (w: number, h: number, out: HTMLElement) => void) {
  ensureStyle();
  const ctl = el("div", "controls");
  const iw = el("input");
  const ih = el("input");
  for (const [inp, v] of [
    [iw, CASES[4]?.w ?? 1],
    [ih, CASES[4]?.h ?? 1],
  ] as const) {
    inp.type = "number";
    inp.min = "1";
    inp.max = String(MAX);
    inp.value = String(v);
    inp.style.width = "70px";
  }
  ctl.append(
    el("span", "ctl-label", "width ="),
    iw,
    el("span", "ctl-label", "height ="),
    ih,
    el("span", "muted", `1 to ${MAX}`),
  );
  const pre = el("div", "controls");
  CASES.forEach((c, i) => {
    const b = el("button", "chip", `${c.w}×${c.h}`);
    b.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    b.addEventListener("click", () => {
      iw.value = String(c.w);
      ih.value = String(c.h);
      go();
    });
    pre.append(b);
  });
  const out = el("div");
  host.append(ctl, pre, out);
  iw.addEventListener("input", go);
  ih.addEventListener("input", go);
  go();
  function go() {
    const w = Math.floor(Number(iw.value));
    const h = Math.floor(Number(ih.value));
    out.innerHTML = "";
    if (!(w >= 1 && w <= MAX && h >= 1 && h <= MAX)) {
      const line = el("div", "result-line");
      line.append(
        el("span", "badge no", "needs whole numbers"),
        el("span", "more", `width and height each from 1 to ${MAX}`),
      );
      out.append(line);
      return;
    }
    render(w, h, out);
  }
}

function resultLine(w: number, h: number) {
  const n = total(w, h);
  const want = wantOf(w, h);
  const line = el("div", "result-line");
  line.append(
    el(
      "span",
      `badge ${want === undefined || want === n ? "ok" : "no"}`,
      `countRectangles(${w}, ${h}) → ${fmt(n)}`,
    ),
  );
  if (want !== undefined) line.append(el("span", "more", "matches freeCodeCamp's expected output"));
  return line;
}

// What did THIS input exercise?
function noteFor(w: number, h: number) {
  if (w === 1 && h === 1)
    return "A 1×1 board holds exactly one rectangle, itself. Two lines each way, one way to pick them: 1 × 1.";
  if (w === h)
    return `A square board: the two factors are equal, ${tri(w)} × ${tri(h)}. The answer is a perfect square, ${fmt(total(w, h))} = ${tri(w)}².`;
  if (w === 1 || h === 1) {
    const n = Math.max(w, h);
    return `A single row of ${n} cells is the triangular number ${tri(n)} (every run of adjacent cells), times 1 for the other side.`;
  }
  return `${w} × ${h} cells: ${tri(w)} ways to pick a width-wise span and ${tri(h)} to pick a height-wise one, so ${fmt(total(w, h))} rectangles.`;
}

// ── DEMO — count every rectangle ─────────────────────────────────────────────
// A board of W×H cells. `rect` is outlined at its first position; `origins` are every top-left corner it can use.
function board(W: number, H: number, sw: number, sh: number) {
  const g = el("div", "rc-board");
  g.style.gridTemplateColumns = `repeat(${W}, 20px)`;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const inRect = x < sw && y < sh;
      const isOrigin = x <= W - sw && y <= H - sh;
      const c = el("i", `${inRect ? "rect" : ""}${isOrigin ? " org" : ""}`, isOrigin ? "•" : "");
      g.append(c);
    }
  return g;
}

function mountBrute(host: HTMLElement) {
  const sel = { w: 2, h: 2 };
  controls(host, (W, H, out) => {
    const n = total(W, H);
    const sw = Math.min(sel.w, W);
    const sh = Math.min(sel.h, H);
    const wrap = el("div", "rc-wrap");
    wrap.append(
      resultLine(W, H),
      el(
        "div",
        "rc-cap",
        `Each cell below is a rectangle <b>size</b> (width across, height down) and the number of places it fits: <b>(${W} − w + 1) × (${H} − h + 1)</b>. Click one.`,
      ),
    );
    const tab = el("div", "rc-tab");
    tab.style.gridTemplateColumns = `repeat(${W + 1}, minmax(30px, auto))`;
    tab.append(el("span", "hd", "h＼w"));
    for (let w = 1; w <= W; w++) tab.append(el("span", "hd", String(w)));
    for (let h = 1; h <= H; h++) {
      tab.append(el("span", "hd", String(h)));
      for (let w = 1; w <= W; w++) {
        const b = el("button", w === sw && h === sh ? "on" : "", String((W - w + 1) * (H - h + 1)));
        b.title = `${w}×${h} fits ${W - w + 1} across, ${H - h + 1} down`;
        b.addEventListener("click", () => {
          sel.w = w;
          sel.h = h;
          out.innerHTML = "";
          // re-render in place with the new pick
          mountRerender();
        });
        tab.append(b);
      }
    }
    wrap.append(tab);
    wrap.append(
      el(
        "div",
        "rc-cap",
        `Size <b>${sw}×${sh}</b> fits <b>${W - sw + 1}</b> across and <b>${H - sh + 1}</b> down = <b>${(W - sw + 1) * (H - sh + 1)}</b> places (green dots are its possible top-left corners; blue is one of them).`,
      ),
      board(W, H, sw, sh),
      el(
        "div",
        "rc-cap",
        `<span class="opcount hot"><span class="n">${fmt(n)}</span> increments</span> · one <code class="inl">count++</code> per rectangle · choosing lines does it in <b>${FORMULA_OPS}</b> operations for the same answer`,
      ),
      el("div", "note", noteFor(W, H)),
    );
    out.append(wrap);
  });
  // The click handler above only needs to redraw; a synthetic input event re-runs controls' go().
  function mountRerender() {
    host.querySelector("input")?.dispatchEvent(new Event("input"));
  }
}

// ── DEMO — choose the lines ──────────────────────────────────────────────────
function mountOpt(host: HTMLElement) {
  const pick = { v: [0, 1], h: [0, 1] };
  controls(host, (W, H, out) => {
    pick.v = pick.v.filter((i) => i <= W);
    pick.h = pick.h.filter((j) => j <= H);
    const S = 26;
    const P = 24;
    const wPx = W * S + 2 * P;
    const hPx = H * S + 2 * P;
    const px = (i: number) => P + i * S;
    const [v0 = 0, v1 = 0] = pick.v;
    const [h0 = 0, h1 = 0] = pick.h;
    const parts: string[] = [];
    if (pick.v.length === 2 && pick.h.length === 2) {
      const x0 = Math.min(...pick.v);
      const y0 = Math.min(...pick.h);
      parts.push(
        `<rect class="fill" x="${px(x0)}" y="${px(y0)}" width="${Math.abs(v0 - v1) * S}" height="${Math.abs(h0 - h1) * S}"/>`,
      );
    }
    for (let i = 0; i <= W; i++)
      parts.push(
        `<line class="ln${pick.v.includes(i) ? " pk" : ""}" x1="${px(i)}" y1="${P}" x2="${px(i)}" y2="${P + H * S}"/>`,
      );
    for (let j = 0; j <= H; j++)
      parts.push(
        `<line class="ln${pick.h.includes(j) ? " pk" : ""}" x1="${P}" y1="${px(j)}" x2="${P + W * S}" y2="${px(j)}"/>`,
      );
    for (let i = 0; i <= W; i++)
      parts.push(
        `<circle class="hd${pick.v.includes(i) ? " on" : ""}" data-v="${i}" cx="${px(i)}" cy="${P - 13}" r="8"/><text x="${px(i)}" y="${P - 13}">${i}</text>`,
      );
    for (let j = 0; j <= H; j++)
      parts.push(
        `<circle class="hd${pick.h.includes(j) ? " on" : ""}" data-h="${j}" cx="${P - 13}" cy="${px(j)}" r="8"/><text x="${P - 13}" y="${px(j)}">${j}</text>`,
      );
    const svg = el("div", "rc-svg");
    svg.innerHTML = `<svg width="${wPx}" height="${hPx}" viewBox="0 0 ${wPx} ${hPx}">${parts.join("")}</svg>`;
    svg.addEventListener("click", (e) => {
      const t = e.target instanceof Element ? e.target.closest("[data-v],[data-h]") : null;
      // The handles are SVG circles, so HTMLElement would never match; SVGElement carries dataset too.
      if (!(t instanceof SVGElement)) return;
      const isV = Object.hasOwn(t.dataset, "v");
      const i = Number(t.getAttribute(isV ? "data-v" : "data-h"));
      const arr = isV ? pick.v : pick.h;
      if (arr.includes(i)) arr.splice(arr.indexOf(i), 1);
      else {
        arr.push(i);
        if (arr.length > 2) arr.shift();
      }
      host.querySelector("input")?.dispatchEvent(new Event("input"));
    });

    const row = (k: string, v: string, hit = false) =>
      `<span class="k">${k}</span><span class="v${hit ? " hit" : ""}">${v}</span>`;
    const tab = el("div", "rc-tabl");
    tab.innerHTML = [
      row(`vertical lines: ${W + 1}; pick 2 → ${W}·${W + 1}/2`, fmt(tri(W))),
      row(`horizontal lines: ${H + 1}; pick 2 → ${H}·${H + 1}/2`, fmt(tri(H))),
      row(`${fmt(tri(W))} × ${fmt(tri(H))}`, fmt(total(W, H)), true),
    ].join("");

    const wrap = el("div", "rc-wrap");
    wrap.append(
      resultLine(W, H),
      el(
        "div",
        "rc-cap",
        pick.v.length === 2 && pick.h.length === 2
          ? `Picked vertical lines <b>${pick.v[0]}</b> and <b>${pick.v[1]}</b>, horizontal lines <b>${pick.h[0]}</b> and <b>${pick.h[1]}</b>: that fences one <b>${Math.abs(v0 - v1)}×${Math.abs(h0 - h1)}</b> rectangle. Click the numbered handles to choose others.`
          : `Click the numbered handles to pick <b>two</b> vertical and <b>two</b> horizontal grid lines. Every such choice is one rectangle.`,
      ),
      svg,
      tab,
      el(
        "div",
        "rc-cap",
        `<span class="opcount cool"><span class="n">${FORMULA_OPS}</span> ops</span> · counting them one by one would do <b>${fmt(total(W, H))}</b> increments for the same answer`,
      ),
      el("div", "note", noteFor(W, H)),
    );
    out.append(wrap);
  });
}

// ── STEP — shared plumbing ───────────────────────────────────────────────────
type Extra = {
  focus?: string;
  changed?: string[];
  eval?: { expr: string; val: boolean };
  done?: boolean;
};
const STEP_INPUT = {
  type: "text",
  label: "width x height =",
  value: label(CASES[1]?.w ?? 1, CASES[1]?.h ?? 1),
  presets: PRESETS,
  hint: `WxH, each 1 to ${MAX}; the first ${OFFICIAL} are official, ${CASES.length - OFFICIAL} are ours`,
};
function parseInput(s: string): { W: number; H: number } | null {
  const g = /^\s*(\d+)\s*[x×,*\s]\s*(\d+)\s*$/iu.exec(s);
  if (!g) return null;
  const W = Number(g[1]);
  const H = Number(g[2]);
  return W >= 1 && W <= MAX && H >= 1 && H <= MAX ? { W, H } : null;
}
const badStep = (s: string): DbgStep[] => [
  {
    line: 2,
    note: `<b>"${esc(s.trim())}"</b> is not a board: write width and height as <code class='inl'>WxH</code>, each from 1 to ${MAX}. Pick a chip.`,
    done: true,
    result: "invalid",
    frames: [{ title: `countRectangles(?)`, vars: {}, changed: [], structs: [] }],
  },
];
const tok = (t: string, html: string) => `<span class="tok" data-t="${t}">${html}</span>`;

// ── STEP — count every rectangle ─────────────────────────────────────────────
const SRC_BRUTE = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">countRectangles</span>(${tok("arg", "width, height")}) {`,
  },
  { ln: 2, html: `  <span class="k">let</span> ${tok("init", "count = 0")};` },
  {
    ln: 3,
    html: `  <span class="k">for</span> (<span class="k">let</span> ${tok("wl", "w = 1; w &lt;= width")}; w++) {`,
  },
  {
    ln: 4,
    html: `    <span class="k">for</span> (<span class="k">let</span> ${tok("hl", "h = 1; h &lt;= height")}; h++) {`,
  },
  {
    ln: 5,
    html: `      <span class="k">for</span> (<span class="k">let</span> ${tok("xl", "x = 0; x + w &lt;= width")}; x++) {`,
  },
  {
    ln: 6,
    html: `        <span class="k">for</span> (<span class="k">let</span> ${tok("yl", "y = 0; y + h &lt;= height")}; y++) {`,
  },
  { ln: 7, html: `          ${tok("inc", "count++")};  <span class="cm">// one rectangle</span>` },
  { ln: 8, html: `        }` },
  { ln: 9, html: `      }` },
  { ln: 10, html: `    }` },
  { ln: 11, html: `  }` },
  { ln: 12, html: `  <span class="k">return</span> ${tok("ret", "count")};` },
  { ln: 13, html: `}` },
];

// A big board is thousands of count++ steps. Up to FINE_LIMIT rectangles every count++ is a step; past that each
// (w, h) size is one step that stands for all its placements, and the middle sizes collapse into ONE step.
function traceBrute(input: string): DbgStep[] {
  const t = parseInput(input);
  if (!t) return badStep(input);
  const { W, H } = t;
  const answer = total(W, H);
  const fine = answer <= FINE_LIMIT;
  const steps: DbgStep[] = [];
  const title = `countRectangles(${W}, ${H})`;
  const done: string[] = []; // fine mode: the rectangles counted so far

  const S = (
    line: number,
    note: string,
    x: Extra & { count?: number; w?: number; h?: number; xy?: string; pos?: [number, number] } = {},
  ) => {
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = {};
    if (line >= 1) {
      vars["width"] = W;
      vars["height"] = H;
    }
    if (line >= 2) vars["count"] = x.count ?? 0;
    if (x.w !== undefined && line >= 3 && line <= 7) vars["w"] = x.w;
    if (x.h !== undefined && line >= 4 && line <= 7) vars["h"] = x.h;
    if (x.xy !== undefined && line === 7) vars["x, y"] = x.xy;
    const structs: { label: string; items: string[]; newest?: boolean }[] = [];
    if (fine && line >= 2)
      structs.push({ label: "counted", items: [...done], newest: line === 7 && done.length > 0 });
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? String(answer) : undefined,
      frames: [
        {
          title,
          vars,
          changed: x.changed ?? [],
          structs,
          ret: x.done ? { value: String(answer) } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `Count every rectangle that fits in a <b>${W}×${H}</b> board. The brute way is to <b>list them</b>: for each size, for each place that size can sit, add one.`,
    { focus: "arg" },
  );
  S(2, `The tally starts at 0. It will go up by exactly one for each rectangle found.`, {
    focus: "init",
    changed: ["count"],
  });

  const list = sizes(W, H);
  const SHOW_HEAD = 4;
  const SHOW_TAIL = 3;
  const elide = !fine && list.length > SHOW_HEAD + SHOW_TAIL + 1;
  let count = 0;
  let lastW = 0;
  const sizeSteps = (s: (typeof list)[number]) => {
    const n = s.nx * s.ny;
    if (s.w !== lastW) {
      lastW = s.w;
      S(
        3,
        `<b>w = ${s.w}</b>: widths of ${s.w} cell${s.w === 1 ? "" : "s"} fit inside the board (${s.w} ≤ ${W}), so try every height with it.`,
        {
          focus: "wl",
          changed: ["w"],
          count,
          w: s.w,
          eval: { expr: `${s.w} <= ${W}`, val: true },
        },
      );
    }
    S(
      4,
      `<b>h = ${s.h}</b>: a ${s.w}×${s.h} rectangle. It can start in <b>${s.nx}</b> column${s.nx === 1 ? "" : "s"} (x from 0 to ${W - s.w}) and <b>${s.ny}</b> row${s.ny === 1 ? "" : "s"} (y from 0 to ${H - s.h}): ${s.nx} × ${s.ny} = <b>${n}</b> place${n === 1 ? "" : "s"}.`,
      {
        focus: "hl",
        changed: ["h"],
        count,
        w: s.w,
        h: s.h,
        eval: { expr: `${s.h} <= ${H}`, val: true },
      },
    );
    if (fine) {
      for (let x = 0; x < s.nx; x++)
        for (let y = 0; y < s.ny; y++) {
          count++;
          done.push(`${s.w}×${s.h} at (${x},${y})`);
          S(
            7,
            `Top-left corner (${x}, ${y}): the ${s.w}×${s.h} fits, so it is one more rectangle. <code class='inl'>count</code> is now <b>${count}</b>.`,
            { focus: "inc", changed: ["count", "x, y"], count, w: s.w, h: s.h, xy: `${x}, ${y}` },
          );
        }
    } else {
      const from = count;
      count += n;
      S(
        7,
        `The two inner loops run <b>${n}</b> time${n === 1 ? "" : "s"} (${s.nx} × ${s.ny}), each doing <code class='inl'>count++</code>. <code class='inl'>count</code> goes from ${fmt(from)} to <b>${fmt(count)}</b>.`,
        {
          focus: "inc",
          changed: ["count"],
          count,
          w: s.w,
          h: s.h,
          xy: `0…${s.nx - 1}, 0…${s.ny - 1}`,
        },
      );
    }
  };
  if (!elide) list.forEach(sizeSteps);
  else {
    list.slice(0, SHOW_HEAD).forEach(sizeSteps);
    const skipped = list.slice(SHOW_HEAD, list.length - SHOW_TAIL);
    const added = skipped.reduce((a, s) => a + s.nx * s.ny, 0);
    const first = skipped[0];
    const last = skipped.at(-1);
    if (!first || !last) throw new Error("nothing skipped");
    count += added;
    lastW = last.w;
    S(
      7,
      `Sizes <b>${first.w}×${first.h} to ${last.w}×${last.h}</b> (${skipped.length} of them) run the same four loops: <b>${fmt(added)}</b> more <code class='inl'>count++</code> calls, omitted so the trace stays readable. <code class='inl'>count</code> jumps to <b>${fmt(count)}</b>.`,
      { focus: "inc", changed: ["count", "w", "h"], count, w: last.w, h: last.h, xy: "…" },
    );
    list.slice(list.length - SHOW_TAIL).forEach(sizeSteps);
  }
  S(
    12,
    `Every size and every place has been visited, and the tally is the answer: <b>${fmt(answer)}</b>. That took <b>${fmt(answer)}</b> increments; choosing two lines each way gets ${fmt(tri(W))} × ${fmt(tri(H))} in ${FORMULA_OPS} operations.`,
    { focus: "ret", count: answer, done: true },
  );
  return steps;
}

// ── STEP — choose the lines ──────────────────────────────────────────────────
const SRC_OPT = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">countRectangles</span>(${tok("arg", "width, height")}) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> ${tok("across", "across = width * (width + 1) / 2")};  <span class="cm">// pick 2 of width+1 vertical lines</span>`,
  },
  {
    ln: 3,
    html: `  <span class="k">const</span> ${tok("down", "down = height * (height + 1) / 2")};  <span class="cm">// pick 2 of height+1 horizontal lines</span>`,
  },
  { ln: 4, html: `  <span class="k">return</span> ${tok("ret", "across * down")};` },
  { ln: 5, html: `}` },
];

function traceOpt(input: string): DbgStep[] {
  const t = parseInput(input);
  if (!t) return badStep(input);
  const { W, H } = t;
  const answer = total(W, H);
  const steps: DbgStep[] = [];
  const range = (n: number) => Array.from({ length: n + 1 }, (_, i) => String(i));
  const S = (line: number, note: string, x: Extra = {}) => {
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = { width: W, height: H };
    if (line >= 2) vars["across"] = tri(W);
    if (line >= 3) vars["down"] = tri(H);
    const structs: { label: string; items: string[] }[] = [];
    if (line >= 2) structs.push({ label: `vertical lines (${W + 1})`, items: range(W) });
    if (line >= 3) structs.push({ label: `horizontal lines (${H + 1})`, items: range(H) });
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? String(answer) : undefined,
      frames: [
        {
          title: `countRectangles(${W}, ${H})`,
          vars,
          changed: x.changed ?? [],
          structs,
          ret: x.done ? { value: String(answer) } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `Count every rectangle in a <b>${W}×${H}</b> board without drawing one. The idea: a rectangle is <b>fenced</b> by two vertical grid lines (its left and right edges) and two horizontal ones (top and bottom), and different choices give different rectangles.`,
    { focus: "arg" },
  );
  S(
    2,
    `A board ${W} cells wide has <b>${W + 1}</b> vertical lines (0 to ${W}). Choosing 2 of them is ${W + 1} × ${W} / 2 = <b>${fmt(tri(W))}</b> ways, because the order of the two does not matter. That is the number of widths-with-positions: every way to place a left edge and a right edge.`,
    { focus: "across", changed: ["across"] },
  );
  S(
    3,
    `The same for height: <b>${H + 1}</b> horizontal lines, choose 2 → <b>${fmt(tri(H))}</b>. The two choices are independent, so they multiply.`,
    { focus: "down", changed: ["down"] },
  );
  S(
    4,
    `<b>${fmt(tri(W))} × ${fmt(tri(H))} = ${fmt(answer)}</b>. ${FORMULA_OPS} operations, the same for 1×1 and for 20×20; counting one by one needs ${fmt(answer)} increments for this board.`,
    { focus: "ret", done: true },
  );
  return steps;
}

export default {
  n: 98,
  id: "rectangle-count",
  title: "Rectangle Count",
  dates: ["2025-11-16"],
  statement: `Given two positive integers representing the <code class="inl">width</code> and <code class="inl">height</code> of a rectangle, determine how many rectangles can fit in the given one. Only count rectangles with integer width and height. <span class="rule">Example: <code class="inl">countRectangles(1, 3)</code> → <code class="inl">6</code>. Three 1x1 rectangles, two 1x2 rectangles, and one 1x3 rectangle.</span>`,
  variants: [
    {
      name: "Count every rectangle",
      tone: "brute",
      cost: "O(W²·H²) — one increment per rectangle",
      approach: `List the rectangles: for every size (w, h), for every top-left corner that size can sit on, <code class='inl'>count++</code>. It is correct and it is what the prompt's example does by hand (3 + 2 + 1), but it spends one increment per rectangle to learn a number that factors into two small ones. The table shows each size and how many places it fits; they add up to the answer. Try <b>11×19</b>, the last official case: <b>12,540</b> increments. Cases 1 to 5 are freeCodeCamp's; <b>1×1</b> and <b>4×4</b> are ours.`,
      code: `// Count rectangles by listing every size and every place it fits.
function countRectangles(width: number, height: number): number {
  let count = 0;
  for (let w = 1; w <= width; w++)
    for (let h = 1; h <= height; h++)
      for (let x = 0; x + w <= width; x++)
        for (let y = 0; y + h <= height; y++) count++; // one rectangle
  return count;
}`,
      mount: mountBrute,
    },
    {
      name: "Step: count every rectangle",
      tone: "brute",
      cost: "line-by-line",
      approach: `A debugger for the listing. On a small board (up to ${FINE_LIMIT} rectangles, such as the official <b>1x3</b>, <b>3x2</b> and <b>1x2</b>) every <code class='inl'>count++</code> is a step, so you can watch the 3 + 2 + 1 of the prompt appear. On a bigger one each size is one step standing for all its places, and the middle sizes collapse into a single step; the official <b>11x19</b> is 209 sizes and 12,540 increments. Type your own <code class='inl'>WxH</code>, or hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, { source: SRC_BRUTE, trace: traceBrute, input: STEP_INPUT }),
    },
    {
      name: "Choose the lines",
      tone: "opt",
      cost: "O(1) — 3 operations",
      approach: `Do not place rectangles; choose their edges. A <b>W×H</b> board has <b>W+1</b> vertical and <b>H+1</b> horizontal grid lines, and any two of each fence exactly one rectangle. Two of W+1 is <b>W(W+1)/2</b>, two of H+1 is <b>H(H+1)/2</b>, and the answer is their product. Click the numbered handles to pick two lines each way and watch the rectangle they fence; every pick is one of the counted rectangles. <b>11×19</b> is 66 × 190 = <b>12,540</b>, the same answer the listing needs 12,540 increments for.`,
      code: `// A rectangle is two of the width+1 vertical lines and two of the height+1 horizontal lines.
function countRectangles(width: number, height: number): number {
  const across = (width * (width + 1)) / 2;  // pick 2 of width + 1 lines
  const down = (height * (height + 1)) / 2;  // pick 2 of height + 1 lines
  return across * down;
}`,
      mount: mountOpt,
    },
    {
      name: "Step: choose the lines",
      tone: "opt",
      cost: "line-by-line",
      approach: `The same board as the listing's trace, run as a count. Four steps, no loop: the vertical pairs, the horizontal pairs, their product. The two panels show the grid lines being chosen from. Compare the step count with the listing's on <b>3x2</b> (18 count++ steps there, 4 here) and on <b>11x19</b>.`,
      mount: (host) => mountDebugger(host, { source: SRC_OPT, trace: traceOpt, input: STEP_INPUT }),
    },
  ],
} satisfies Challenge;
