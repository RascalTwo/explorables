// #103 · LCM — the product with the shared part removed once: lcm = a / gcd(a, b) × b.
// a × b counts every prime the two numbers share twice, and the gcd is exactly that shared part, so dividing it out
// once leaves the smallest number both divide. This is the sibling of #97 (GCD): Euclid's remainders turn up again here.
// Two approaches, each paired with its own line-by-line step-through debugger:
//   • BRUTE — walk the multiples of the larger number (big, 2·big, 3·big, ...) and stop at the first one the smaller
//             number divides. The wasteful act is testing every multiple on the way: small / gcd of them, 13 tests to
//             learn that lcm(13, 17) is 221, and 99,989 for two coprime numbers near 100,000.
//   • OPT   — compute it: Euclid's gcd (a handful of remainders, see #97), then one division and one multiplication.
//             Searching vs. closed form: different mental models, not one loop with a line changed.
// Honest size of the win: it only shows when small / gcd is big. On the official set the walk is short too, and it
// even WINS at the bottom: lcm(10, 100) is one test against 2 remainders + 2 more operations, and lcm(4, 6) is 2 tests
// against 5 operations. The gap opens at lcm(13, 17) (13 tests against 6 operations) and is large only for big
// coprime pairs (99,989 against 5). Inputs are capped at 99,999, so it is a constant factor, not an asymptotic problem.
// Both pass all 5 official tests, so the grader never tells them apart; the cost gap is ours to show.
// Positive integers only, as in every official case (the statement says "two integers" but defines the LCM for positive ones).
// Flip the Approach toggle on 99991, 99989 to see 99,989 tests against 5 operations.
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

// Demo input: two positive integers, each 1 to 99,999 (the walk would otherwise grind the page).
//   4,6  9,6  10,100  13,17  45,70   the 5 official freeCodeCamp cases, in the grader's order
//   99991,99989  ours: two large coprime numbers, where the walk is longest and the formula is 5 operations
//   33333,99999  ours: the smaller number divides the larger, so the walk stops on its first test
//                (its best case, and where the formula does more work than the walk)
// The step-throughs keep all seven: the walk elides the middle of a long run (see traceBrute).
const CASES: [number, number][] = [
  [4, 6],
  [9, 6],
  [10, 100],
  [13, 17],
  [45, 70],
  [99991, 99989],
  [33333, 99999],
];
const OFFICIAL = 5; // CASES[0..4] are freeCodeCamp's; the rest are ours.
const WANT: Record<string, number> = {
  "4,6": 12,
  "9,6": 18,
  "10,100": 100,
  "13,17": 221,
  "45,70": 630,
};
const MAX = 99999;
const key = (x: number, y: number) => `${x},${y}`;
const fmt = (n: number) => n.toLocaleString("en-US");

// Two integers 1 to 99,999 separated by a comma or a space.
function parsePair(s: string): [number, number] | null {
  const g = /^\s*(\d{1,5})\s*[, ]\s*(\d{1,5})\s*$/u.exec(s);
  if (!g) return null;
  const x = Number(g[1]);
  const y = Number(g[2]);
  return x < 1 || y < 1 || x > MAX || y > MAX ? null : [x, y];
}

interface Round {
  x: number;
  y: number;
  q: number;
  r: number;
}
// Euclid, written out: one entry per pass of the loop. The last row has r = 0 and its y is the gcd.
function euclid(x0: number, y0: number): { rounds: Round[]; g: number } {
  const rounds: Round[] = [];
  let x = x0;
  let y = y0;
  while (y !== 0) {
    const r = x % y;
    rounds.push({ x, y, q: Math.floor(x / y), r });
    x = y;
    y = r;
  }
  return { rounds, g: x };
}

interface Model {
  a: number;
  b: number;
  big: number;
  small: number;
  g: number;
  rounds: Round[];
  lcm: number;
  tests: number; // multiples the walk tests: big, 2·big, ... up to the lcm
  ops: number; // the formula's work: one remainder per round, plus the division and the multiplication
}
function model(a: number, b: number): Model {
  const { rounds, g } = euclid(a, b);
  const big = Math.max(a, b);
  const lcm = (a / g) * b;
  return {
    a,
    b,
    big,
    small: Math.min(a, b),
    g,
    rounds,
    lcm,
    tests: lcm / big,
    ops: rounds.length + 2,
  };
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
    .lc-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .lc-row { display:flex; flex-wrap:wrap; gap:5px; }
    .lc-c { font:700 13px var(--mono); padding:4px 9px; border-radius:7px; border:1px dashed var(--border); background:var(--panel-2); color:var(--muted); }
    .lc-c.no { border-color:var(--danger); color:var(--danger); }
    .lc-c.hit { border:1px solid var(--good); color:var(--good); }
    .lc-c.gap { border-style:none; background:none; }
    .lc-bar { height:10px; border-radius:5px; background:var(--panel-2); border:1px solid var(--border); overflow:hidden; }
    .lc-bar i { display:block; height:100%; background:var(--danger); }
    .lc-cap { font:12px var(--mono); color:var(--muted); }
    .lc-cap b { color:var(--text); }
    .lc-tab { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:4px 16px; font:13px var(--mono); padding:8px 12px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); }
    .lc-tab .k { color:var(--muted); }
    .lc-tab .v { color:var(--text); text-align:right; }
    .lc-tab .v.hit { color:var(--accent); font-weight:700; }
  `,
    ),
  );
}

// Text field + a chip per case; `render` receives the model and fills `out`.
function controls(host: HTMLElement, render: (m: Model, out: HTMLElement) => void) {
  ensureStyle();
  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "text";
  inp.value = key(...(CASES[3] ?? [1, 1]));
  inp.style.width = "130px";
  ctl.append(
    el("span", "ctl-label", "a, b ="),
    inp,
    el("span", "muted", `two positive integers, each 1 to ${fmt(MAX)}`),
  );
  const pre = el("div", "controls");
  CASES.forEach((c, i) => {
    const b = el("button", "chip", key(...c));
    b.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    b.addEventListener("click", () => {
      inp.value = key(...c);
      go();
    });
    pre.append(b);
  });
  const out = el("div");
  host.append(ctl, pre, out);
  inp.addEventListener("input", go);
  go();
  function go() {
    out.innerHTML = "";
    const p = parsePair(inp.value);
    if (!p) {
      const line = el("div", "result-line");
      line.append(el("span", "badge no", `"${esc(inp.value.trim())}" is not a pair`));
      line.append(el("span", "more", `needs two integers from 1 to ${fmt(MAX)}, like 13,17`));
      out.append(line);
      return;
    }
    render(model(p[0], p[1]), out);
  }
}

function resultLine({ a, b, lcm }: Model) {
  const want = WANT[key(a, b)];
  const line = el("div", "result-line");
  line.append(
    el(
      "span",
      `badge ${want === undefined || want === lcm ? "ok" : "no"}`,
      `lcm(${a}, ${b}) → ${fmt(lcm)}`,
    ),
  );
  if (want !== undefined) line.append(el("span", "more", "matches freeCodeCamp's expected output"));
  return line;
}

// What did THIS input exercise?
function noteFor(m: Model) {
  const { a, b, big, small, g, lcm, tests, ops } = m;
  if (a === b)
    return `Equal numbers: ${a} is a multiple of itself, so the walk stops on its first test and the lcm is ${a}.`;
  if (g === small)
    return `${small} divides ${big}, so the larger number <b>is</b> the lcm: the walk stops on its first test, and the gcd is ${small} so <code class='inl'>${big} / ${small} × ${small}</code> returns ${big}. This is the walk's best case: ${ops} operations is more work than 1 test.`;
  if (g === 1)
    return `${a} and ${b} are <b>coprime</b>: they share no factor, so the lcm is the full product ${fmt(a)} × ${fmt(b)} = <b>${fmt(lcm)}</b>, and the walk has to test every multiple of ${fmt(big)} up to it: <b>${fmt(tests)}</b> tests. The formula divides by a gcd of 1 and multiplies.`;
  return `${a} and ${b} share the factor <b>${g}</b>, so the lcm ${fmt(lcm)} is ${fmt(g)} times smaller than the product ${fmt(a * b)}. The walk reaches it at the ${fmt(tests)}th multiple of ${fmt(big)}; the formula takes ${ops} operations.`;
}

// ── DEMO — walk the multiples ────────────────────────────────────────────────
function mountBrute(host: HTMLElement) {
  controls(host, (m, out) => {
    const { big, small, tests, ops } = m;
    const wrap = el("div", "lc-wrap");
    wrap.append(resultLine(m));

    // The multiples big, 2·big, ... lcm, in the order they are tested; a long run keeps the first 18 and the last 3.
    const row = el("div", "lc-row");
    const chip = (k: number) =>
      row.append(
        el(
          "span",
          `lc-c ${k === tests ? "hit" : "no"}`,
          `${fmt(k * big)}${k === tests ? " ✓" : ""}`,
        ),
      );
    if (tests <= 24) for (let k = 1; k <= tests; k++) chip(k);
    else {
      for (let k = 1; k <= 18; k++) chip(k);
      row.append(el("span", "lc-c gap", `… ${fmt(tests - 21)} more … `));
      for (let k = tests - 2; k <= tests; k++) chip(k);
    }
    wrap.append(
      row,
      el("div", "lc-bar", `<i style="width:${(tests / MAX) * 100}%"></i>`),
      el(
        "div",
        "lc-cap",
        `each chip is one test: is the multiple of <b>${fmt(big)}</b> divisible by <b>${fmt(small)}</b>? red = no, green = the first that is`,
      ),
      el(
        "div",
        "lc-cap",
        `<span class="opcount hot"><span class="n">${fmt(tests)}</span> tests</span> · the gcd formula would do <b>${ops}</b> operations for the same answer`,
      ),
      el("div", "note", noteFor(m)),
    );
    out.append(wrap);
  });
}

// ── DEMO — divide out the gcd ────────────────────────────────────────────────
function mountFormula(host: HTMLElement) {
  controls(host, (m, out) => {
    const { a, b, g, rounds, lcm, tests, ops } = m;
    const row = (k: string, v: string, hit = false) =>
      `<span class="k">${k}</span><span class="v${hit ? " hit" : ""}">${v}</span>`;
    const tab = el("div", "lc-tab");
    tab.innerHTML = [
      row(
        `gcd(${fmt(a)}, ${fmt(b)}) by Euclid, ${rounds.length} remainder${rounds.length === 1 ? "" : "s"} (the same loop as #97)`,
        fmt(g),
      ),
      row(
        `a / gcd: divide first, so the product never exceeds the answer`,
        `${fmt(a)} / ${fmt(g)} = ${fmt(a / g)}`,
      ),
      row(`(a / gcd) × b`, `${fmt(a / g)} × ${fmt(b)} = ${fmt(lcm)}`, true),
      row(`check: lcm × gcd = a × b`, `${fmt(lcm)} × ${fmt(g)} = ${fmt(a * b)}`),
    ].join("");
    const wrap = el("div", "lc-wrap");
    wrap.append(
      resultLine(m),
      tab,
      el(
        "div",
        "lc-cap",
        `<span class="opcount cool"><span class="n">${ops}</span> ops</span> · walking the multiples would do <b>${fmt(tests)}</b> test${tests === 1 ? "" : "s"} for the same answer`,
      ),
      el("div", "note", noteFor(m)),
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
  label: "a, b =",
  value: key(...(CASES[3] ?? [1, 1])),
  presets: CASES.map((c) => key(...c)),
  hint: `two integers 1 to ${fmt(MAX)}; the first ${OFFICIAL} are official, ${CASES.length - OFFICIAL} are ours`,
};
const badStep = (s: string): DbgStep[] => [
  {
    line: 1,
    note: `<b>"${esc(s.trim())}"</b> is not two positive integers (1 to ${fmt(MAX)}), so there is nothing to trace. Pick a chip.`,
    done: true,
    result: "invalid",
    frames: [{ title: `lcm(${esc(s.trim())})`, vars: {}, changed: [], structs: [] }],
  },
];
const tok = (t: string, html: string) => `<span class="tok" data-t="${t}">${html}</span>`;

// ── STEP — walk the multiples ────────────────────────────────────────────────
const SRC_BRUTE = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">lcm</span>(${tok("arg", "a, b")}) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> ${tok("big", "big = Math.<span class='fn'>max</span>(a, b)")};`,
  },
  {
    ln: 3,
    html: `  <span class="k">const</span> ${tok("small", "small = Math.<span class='fn'>min</span>(a, b)")};`,
  },
  {
    ln: 4,
    html: `  <span class="k">let</span> ${tok("init", "m = big")};  <span class="cm">// the first multiple of the larger number</span>`,
  },
  { ln: 5, html: `  <span class="k">while</span> (${tok("test", "m % small !== 0")}) {` },
  { ln: 6, html: `    ${tok("next", "m += big")};` },
  { ln: 7, html: `  }` },
  {
    ln: 8,
    html: `  <span class="k">return</span> ${tok("ret", "m")};  <span class="cm">// the first multiple both divide</span>`,
  },
  { ln: 9, html: `}` },
];

// A long walk would be thousands of identical test-and-step pairs. Show the first three failures and the last two,
// and replace the middle with ONE step that says how many tests it stands for and where m stands after.
function traceBrute(input: string): DbgStep[] {
  const p = parsePair(input);
  if (!p) return badStep(input);
  const mo = model(p[0], p[1]);
  const { a, b, big, small, lcm, tests, ops } = mo;
  const steps: DbgStep[] = [];
  let m = big;
  const S = (line: number, note: string, ex: Extra = {}) => {
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = { a, b };
    if (line >= 2) vars["big"] = big;
    if (line >= 3) vars["small"] = small;
    if (line >= 4) vars["m"] = m;
    steps.push({
      line,
      note,
      focus: ex.focus,
      eval: ex.eval,
      done: ex.done,
      result: ex.done ? String(lcm) : undefined,
      frames: [
        {
          title: `lcm(${a}, ${b})`,
          vars,
          changed: ex.changed ?? [],
          structs: [],
          ret: ex.done ? { value: String(lcm) } : undefined,
        },
      ],
    });
  };
  const fail = (k: number) => {
    m = k * big;
    S(
      5,
      `Test <b>m = ${fmt(m)}</b> (${k} × ${fmt(big)}): ${fmt(m)} % ${fmt(small)} = ${fmt(m % small)}, not 0, so ${fmt(small)} does not divide it. The while-test is true: try the next multiple.`,
      { focus: "test", eval: { expr: `${m} % ${small} !== 0`, val: true } },
    );
    m += big;
    S(
      6,
      `Step to the next multiple of ${fmt(big)}: <b>m = ${fmt(m)}</b> (${k + 1} × ${fmt(big)}). One multiple rejected, one test spent.`,
      {
        focus: "next",
        changed: ["m"],
      },
    );
  };

  S(
    1,
    `Find the least common multiple of <b>${a}</b> and <b>${b}</b> by walking up the multiples of the larger one. The lcm is a multiple of both, so it is a multiple of ${fmt(big)} too, and the first one the smaller number also divides is the least.`,
    { focus: "arg" },
  );
  S(
    2,
    `The larger number is <b>${fmt(big)}</b>; the walk steps in multiples of it, so no multiple of ${fmt(big)} is skipped.`,
    {
      focus: "big",
      changed: ["big"],
    },
  );
  S(
    3,
    `The smaller number is <b>${fmt(small)}</b>; it is the one each multiple is tested against.`,
    {
      focus: "small",
      changed: ["small"],
    },
  );
  S(
    4,
    `Start at <b>m = ${fmt(big)}</b>, the first multiple. The answer is the ${fmt(tests)}th multiple, so ${fmt(tests - 1)} will be rejected on the way.`,
    {
      focus: "init",
      changed: ["m"],
    },
  );
  const F = tests - 1;
  const HEAD = 3;
  const TAIL = 2;
  if (F <= HEAD + TAIL + 1) {
    for (let k = 1; k <= F; k++) fail(k);
  } else {
    for (let k = 1; k <= HEAD; k++) fail(k);
    const from = HEAD + 1;
    const to = F - TAIL;
    m = (F - TAIL + 1) * big;
    S(
      6,
      `Multiples <b>${fmt(from)} to ${fmt(to)}</b> of ${fmt(big)} fail the same test the same way: <b>${fmt(to - from + 1)}</b> more tests and steps (omitted here so the trace stays readable). <code class='inl'>m</code> is now <b>${fmt(m)}</b>. This is the bill the gcd formula avoids.`,
      { focus: "next", changed: ["m"] },
    );
    for (let k = F - TAIL + 1; k <= F; k++) fail(k);
  }
  m = lcm;
  S(
    5,
    `Test <b>m = ${fmt(m)}</b> (${fmt(tests)} × ${fmt(big)}): ${fmt(m)} % ${fmt(small)} = 0, so ${fmt(small)} divides it. The while-test is false and the walk ends after <b>${fmt(tests)}</b> tests.`,
    { focus: "test", eval: { expr: `${m} % ${small} !== 0`, val: false } },
  );
  S(
    8,
    `Return <b>${fmt(lcm)}</b>: every smaller multiple of ${fmt(big)} was rejected, so this first hit is the least. It took ${fmt(tests)} test${tests === 1 ? "" : "s"}; the gcd formula does it in ${ops} operations.`,
    { focus: "ret", done: true },
  );
  return steps;
}

// ── STEP — divide out the gcd ────────────────────────────────────────────────
const SRC_OPT = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">lcm</span>(${tok("arg", "a, b")}) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> ${tok("g", "g = <span class='fn'>gcd</span>(a, b)")};  <span class="cm">// Euclid, as in #97</span>`,
  },
  {
    ln: 3,
    html: `  <span class="k">return</span> ${tok("ret", "(a / g) * b")};  <span class="cm">// divide first: a / g is exact</span>`,
  },
  { ln: 4, html: `}` },
  { ln: 5, html: `` },
  {
    ln: 6,
    html: `<span class="k">function</span> <span class="fn">gcd</span>(${tok("garg", "x, y")}) {`,
  },
  { ln: 7, html: `  <span class="k">while</span> (${tok("test", "y !== 0")}) {` },
  { ln: 8, html: `    <span class="k">const</span> ${tok("rem", "r = x % y")};` },
  { ln: 9, html: `    ${tok("shiftx", "x = y")};` },
  { ln: 10, html: `    ${tok("shifty", "y = r")};` },
  { ln: 11, html: `  }` },
  { ln: 12, html: `  <span class="k">return</span> ${tok("gret", "x")};` },
  { ln: 13, html: `}` },
];

function traceOpt(input: string): DbgStep[] {
  const p = parsePair(input);
  if (!p) return badStep(input);
  const mo = model(p[0], p[1]);
  const { a, b, g, rounds, lcm, tests, ops } = mo;
  const steps: DbgStep[] = [];
  let x = a;
  let y = b;
  let r = 0;
  let inG = false; // is the gcd frame on the stack?
  let gDone = false; // has `const g` run?
  let retG = false; // is gcd returning?
  const S = (line: number, note: string, ex: Extra = {}) => {
    // A name appears in the panel only once the line that declares it has run.
    const lcmVars: Record<string, unknown> = { a, b };
    if (gDone) lcmVars["g"] = g;
    const frames: DbgStep["frames"] = [
      {
        title: `lcm(${a}, ${b})`,
        vars: lcmVars,
        changed: inG ? [] : (ex.changed ?? []),
        structs: [],
        ret: ex.done ? { value: String(lcm) } : undefined,
      },
    ];
    if (inG) {
      const gv: Record<string, unknown> = { x, y };
      if (line >= 8 && line <= 10) gv["r"] = r;
      frames.push({
        title: `gcd(${a}, ${b})`,
        vars: gv,
        changed: ex.changed ?? [],
        structs: [],
        ret: retG ? { value: String(g) } : undefined,
      });
    }
    steps.push({
      line,
      note,
      focus: ex.focus,
      eval: ex.eval,
      done: ex.done,
      result: ex.done ? String(lcm) : undefined,
      frames,
    });
  };

  S(
    1,
    `Find the least common multiple of <b>${a}</b> and <b>${b}</b> without searching. a × b counts every factor the two numbers share <b>twice</b>, and their gcd is exactly the shared part, so <code class='inl'>a × b / gcd</code> is the smallest number both divide.`,
    { focus: "arg" },
  );
  S(2, `Ask for <code class='inl'>gcd(${a}, ${b})</code>. That is #97's Euclid loop, run below.`, {
    focus: "g",
  });
  inG = true;
  S(
    6,
    `Enter <code class='inl'>gcd(${a}, ${b})</code>: a second frame on the stack, with its own x and y.`,
    {
      focus: "garg",
    },
  );
  rounds.forEach((o, i) => {
    S(7, `<b>y = ${o.y}</b>, not 0, so there is still a remainder to take. (Round ${i + 1}.)`, {
      focus: "test",
      eval: { expr: `${o.y} !== 0`, val: true },
    });
    r = o.r;
    S(
      8,
      o.q === 0
        ? `<code class='inl'>${o.x} % ${o.y}</code> is <b>${o.r}</b>: ${o.x} is smaller than ${o.y}, so this round only swaps the pair.`
        : `<code class='inl'>${o.x} % ${o.y}</code>: ${o.y} goes into ${o.x} ${o.q} time${o.q === 1 ? "" : "s"}, leaving <b>${o.r}</b>.`,
      { focus: "rem", changed: ["r"] },
    );
    x = o.y;
    S(9, `x becomes the old y, <b>${x}</b>.`, { focus: "shiftx", changed: ["x"] });
    y = o.r;
    S(
      10,
      y === 0
        ? `y becomes the remainder, <b>0</b>: ${x} divides the old pair exactly.`
        : `y becomes the remainder, <b>${y}</b>. The pair is now (${x}, ${y}).`,
      { focus: "shifty", changed: ["y"] },
    );
  });
  S(
    7,
    `<b>y = 0</b>, so the loop ends after <b>${rounds.length}</b> remainder${rounds.length === 1 ? "" : "s"}.`,
    {
      focus: "test",
      eval: { expr: `${y} !== 0`, val: false },
    },
  );
  retG = true;
  S(12, `Return <b>${g}</b>: the gcd, the part ${a} and ${b} share.`, { focus: "gret" });
  inG = false;
  retG = false;
  gDone = true;
  S(2, `Back in lcm: <b>g = ${g}</b>.`, { focus: "g", changed: ["g"] });
  S(
    3,
    `<b>(${a} / ${g}) × ${b} = ${fmt(a / g)} × ${fmt(b)} = ${fmt(lcm)}</b>. Dividing by g first keeps the intermediate no larger than the answer. ${ops} operations (${rounds.length} remainder${rounds.length === 1 ? "" : "s"}, one division, one multiplication); walking the multiples of ${fmt(mo.big)} would have taken ${fmt(tests)} test${tests === 1 ? "" : "s"}.`,
    { focus: "ret", done: true },
  );
  return steps;
}

export default {
  n: 103,
  id: "lcm",
  title: "LCM",
  dates: ["2025-11-21"],
  statement: `Given two integers, return their least common multiple (LCM): the smallest positive integer that is a multiple of both numbers. <span class="rule">Example: <code class="inl">lcm(4, 6)</code> → <code class="inl">12</code>, because the multiples of 4 are 4, 8, 12, the multiples of 6 are 6, 12, 18, and 12 is the smallest number in both lists.</span>`,
  variants: [
    {
      name: "Walk the multiples",
      tone: "brute",
      cost: "O(small / gcd) — one test per multiple",
      approach: `Step through the multiples of the larger number (<code class='inl'>big</code>, <code class='inl'>2·big</code>, <code class='inl'>3·big</code>, ...) and stop at the first one the smaller number divides. It is correct: the lcm is a multiple of both, so it is among them, and the first hit is the least. The waste is plain on the chips: every multiple on the way is divided and rejected, 13 of them to reach 221 for <code class='inl'>lcm(13, 17)</code>. It passes all five official cases (the grader never times it), so the cost gap is ours to show, and on small inputs the walk is genuinely cheap: it even wins on <b>10,100</b> (one test). Try <b>13,17</b>, then <b>99991,99989</b>, two coprime numbers where it takes 99,989 tests. Pairs 99991,99989 and 33333,99999 are ours. Type any pair from 1 to 99,999.`,
      code: `// Walk the multiples of the larger number until one is also a multiple of the smaller.
function lcm(a: number, b: number): number {
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  let m = big;
  while (m % small !== 0) m += big;
  return m;
}`,
      mount: mountBrute,
    },
    {
      name: "Step: walk the multiples",
      tone: "brute",
      cost: "line-by-line",
      approach: `A debugger for the walk. Watch <code class='inl'>m</code> climb by <code class='inl'>big</code> and each test reject it. A long walk shows the first three failures and the last two, with one step standing in for all the tests between (its note says how many, and where <code class='inl'>m</code> stands after them). The default is <b>13,17</b>, the official case with the longest walk (13 tests); <b>10,100</b> hits on the first test. <b>99991,99989</b> is ours and elides almost all of 99,989 tests. The first five are official, the last two are ours. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, { source: SRC_BRUTE, trace: traceBrute, input: STEP_INPUT }),
    },
    {
      name: "Divide out the gcd",
      tone: "opt",
      cost: "O(log min(a, b)) — gcd, then 2 operations",
      approach: `Compute it. <code class='inl'>a × b</code> counts every factor the two numbers share twice, and the gcd is exactly that shared part, so <code class='inl'>lcm = a / gcd(a, b) × b</code>. The gcd is Euclid's remainders from #97 (<code class='inl'>gcd(x, y) = gcd(y, x % y)</code> until the remainder is 0), then one division and one multiplication. Divide first: <code class='inl'>a / g</code> is exact and the product never exceeds the answer. Same answers on the same five official cases, and the counters show where it pays: 6 operations against 13 tests on <b>13,17</b>, and 5 against 99,989 on <b>99991,99989</b>. On <b>10,100</b> and <b>4,6</b> the walk is cheaper, because there is little to walk. The last table row checks <code class='inl'>lcm × gcd = a × b</code>.`,
      code: `// lcm × gcd = a × b, so divide the shared part out once. gcd is Euclid's remainders (see #97).
function gcd(x: number, y: number): number {
  while (y !== 0) {
    const r = x % y;
    x = y;
    y = r;
  }
  return x;
}

function lcm(a: number, b: number): number {
  return (a / gcd(a, b)) * b; // divide first: a / g is exact
}`,
      mount: mountFormula,
    },
    {
      name: "Step: gcd formula",
      tone: "opt",
      cost: "call stack",
      approach: `The same input as the walk trace, run as the formula. <code class='inl'>lcm</code> calls <code class='inl'>gcd</code>, so a second frame appears on the stack while Euclid's loop runs and disappears when it returns <code class='inl'>g</code>; the last line is the one division and one multiplication. The note on the final step counts the operations against the walk's tests. Try <b>13,17</b> (4 remainders against 13 tests) and <b>99991,99989</b> (3 against 99,989). On <b>4,6</b> the first remainder just swaps the pair. The first five cases are official, the last two are ours. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) => mountDebugger(host, { source: SRC_OPT, trace: traceOpt, input: STEP_INPUT }),
    },
  ],
} satisfies Challenge;
