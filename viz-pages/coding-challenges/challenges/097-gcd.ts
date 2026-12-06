// #97 · GCD — never search for it: gcd(x, y) = gcd(y, x mod y), and it shrinks fast.
// Anything that divides both x and y divides x − q·y, which is the remainder, so the pair can be shrunk to
// (y, x mod y) without losing a single common divisor. Repeat until the remainder is 0; the last y is the answer.
// Two approaches, each paired with its own line-by-line step-through debugger:
//   • BRUTE — count down from min(x, y) and test every d against both numbers; the first hit is the largest. The
//             wasteful act is dividing by every candidate between the answer and the smaller number: 2,593 tests
//             to learn that gcd(3456, 4320) is 864 (a divisor can be a long way below min).
//   • OPT   — Euclid: replace (x, y) by (y, x mod y) until y is 0. Two remainders for that same pair. Searching
//             vs. shrinking: different mental models, not one loop with a line changed.
// Honest size of the win: the inputs here are capped at 99,999, so the worst case is ~10^5 tests against ~25 rounds
// (the remainder at least halves every two rounds, so rounds are O(log min)). That is a visible gap you can see
// on the counters, not an asymptotic problem at this size. It also reverses at the very bottom: gcd(10, 100) is
// one test for the countdown (10 divides both) against two remainders for Euclid, and gcd(4, 6) is 3 against 3.
// Both pass all 5 official tests, so the grader never tells them apart; the cost gap is ours to show.
// Flip the Approach toggle on 99991, 99989 to see 99,989 tests against 3 remainders for the same answer, 1.
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

// Demo input: two positive integers, each 1 to 99,999 (the countdown would otherwise grind the page).
//   4,6  20,15  13,17  654,456  3456,4320   the 5 official freeCodeCamp cases, in the grader's order
//   10,100     ours: the smaller number divides the larger, so the countdown stops on its first test
//              (its best case, and the one pair where Euclid does more work)
//   89,144     ours: consecutive Fibonacci numbers, Euclid's worst case (every quotient is 1, so the
//              remainder shrinks as slowly as it can), and still 11 rounds against 89 tests
//   99991,99989 ours: two large coprime numbers, 99,989 tests against 3 remainders
// The step-throughs keep all eight: the countdown elides the middle of a long run (see traceBrute).
const CASES: [number, number][] = [
  [4, 6],
  [20, 15],
  [13, 17],
  [654, 456],
  [3456, 4320],
  [10, 100],
  [89, 144],
  [99991, 99989],
];
const OFFICIAL = 5; // CASES[0..4] are freeCodeCamp's; the rest are ours.
const WANT: Record<string, number> = {
  "4,6": 2,
  "20,15": 5,
  "13,17": 1,
  "654,456": 6,
  "3456,4320": 864,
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
// Euclid, written out: one entry per pass of the loop. The last row has r = 0 and its y is the answer.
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
// The countdown tests every d from min(x, y) down to the gcd, inclusive: that is min - gcd + 1 tests.
const bruteTests = (x: number, y: number, g: number) => Math.min(x, y) - g + 1;

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .gc-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .gc-row { display:flex; flex-wrap:wrap; gap:5px; }
    .gc-c { font:700 13px var(--mono); padding:4px 9px; border-radius:7px; border:1px dashed var(--border); background:var(--panel-2); color:var(--muted); }
    .gc-c.no { border-color:var(--danger); color:var(--danger); }
    .gc-c.hit { border:1px solid var(--good); color:var(--good); }
    .gc-c.gap { border-style:none; background:none; }
    .gc-bar { height:10px; border-radius:5px; background:var(--panel-2); border:1px solid var(--border); overflow:hidden; }
    .gc-bar i { display:block; height:100%; background:var(--danger); }
    .gc-cap { font:12px var(--mono); color:var(--muted); }
    .gc-cap b { color:var(--text); }
    .gc-tab { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:4px 16px; font:13px var(--mono); padding:8px 12px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); }
    .gc-tab .k { color:var(--muted); }
    .gc-tab .v { color:var(--text); text-align:right; }
    .gc-tab .v.hit { color:var(--accent); font-weight:700; }
  `,
    ),
  );
}

// Text field + a chip per case; `render` receives the parsed pair and fills `out`.
function controls(host: HTMLElement, render: (x: number, y: number, out: HTMLElement) => void) {
  ensureStyle();
  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "text";
  inp.value = key(...(CASES[4] ?? [1, 1]));
  inp.style.width = "130px";
  ctl.append(
    el("span", "ctl-label", "x, y ="),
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
      line.append(el("span", "more", `needs two integers from 1 to ${fmt(MAX)}, like 3456,4320`));
      out.append(line);
      return;
    }
    render(p[0], p[1], out);
  }
}

function resultLine(x: number, y: number, g: number) {
  const want = WANT[key(x, y)];
  const line = el("div", "result-line");
  line.append(
    el("span", `badge ${want === undefined || want === g ? "ok" : "no"}`, `gcd(${x}, ${y}) → ${g}`),
  );
  if (want !== undefined) line.append(el("span", "more", "matches freeCodeCamp's expected output"));
  return line;
}

// What did THIS input exercise?
function noteFor(x: number, y: number, g: number, tests: number, rounds: number) {
  const m = Math.min(x, y);
  const bits: string[] = [];
  if (x === y) bits.push(`Equal numbers: the largest divisor of ${x} is ${x} itself.`);
  else if (g === m)
    bits.push(
      `${m} divides ${Math.max(x, y)}, so the smaller number <b>is</b> the gcd. The countdown stops on its first test; Euclid still needs ${rounds} remainder${rounds === 1 ? "" : "s"}${x < y ? " (the first just swaps the pair)" : ""} before it sees a remainder of 0.`,
    );
  else if (g === 1)
    bits.push(
      `${x} and ${y} are <b>coprime</b>: the only divisor they share is 1, so the countdown has to test every d from ${m} all the way down to 1, ${fmt(tests)} tests, while the remainders reach 1 and then 0 in ${rounds} rounds.`,
    );
  else
    bits.push(
      `The answer ${g} sits ${fmt(m - g)} below min(${x}, ${y}) = ${m}, and the countdown rejects every d in between, one test each: ${fmt(tests)} tests against ${rounds} remainders.`,
    );
  if (x < y && g !== m)
    bits.push(
      `With x &lt; y the first round gives <code class='inl'>${x} % ${y} = ${x}</code>, which just swaps the pair, so the order you type them never changes the answer.`,
    );
  return bits.join(" ");
}

// ── DEMO — try every divisor ─────────────────────────────────────────────────
function mountBrute(host: HTMLElement) {
  controls(host, (x, y, out) => {
    const { rounds, g } = euclid(x, y);
    const m = Math.min(x, y);
    const tests = bruteTests(x, y, g);
    const wrap = el("div", "gc-wrap");
    wrap.append(resultLine(x, y, g));

    // The candidates d = m, m-1, ... g, in the order they are tested; a long run keeps the first 18 and the last 3.
    const row = el("div", "gc-row");
    const chip = (d: number) =>
      row.append(el("span", `gc-c ${d === g ? "hit" : "no"}`, `${fmt(d)}${d === g ? " ✓" : ""}`));
    if (tests <= 24) for (let d = m; d >= g; d--) chip(d);
    else {
      for (let d = m; d > m - 18; d--) chip(d);
      row.append(el("span", "gc-c gap", `… ${fmt(tests - 21)} more … `));
      for (let d = g + 2; d >= g; d--) chip(d);
    }
    wrap.append(
      row,
      el("div", "gc-bar", `<i style="width:${(tests / MAX) * 100}%"></i>`),
      el(
        "div",
        "gc-cap",
        `each chip is one test: <b>x % d</b> and <b>y % d</b> both 0? red = no, green = the first d that divides both`,
      ),
      el(
        "div",
        "gc-cap",
        `<span class="opcount hot"><span class="n">${fmt(tests)}</span> tests</span> · Euclid's remainders would do <b>${rounds.length}</b> for the same answer`,
      ),
      el("div", "note", noteFor(x, y, g, tests, rounds.length)),
    );
    out.append(wrap);
  });
}

// ── DEMO — Euclid's remainders ───────────────────────────────────────────────
function mountEuclid(host: HTMLElement) {
  controls(host, (x, y, out) => {
    const { rounds, g } = euclid(x, y);
    const tests = bruteTests(x, y, g);
    const row = (k: string, v: string, hit = false) =>
      `<span class="k">${k}</span><span class="v${hit ? " hit" : ""}">${v}</span>`;
    const tab = el("div", "gc-tab");
    tab.innerHTML = [
      ...rounds.map((r, i) =>
        row(
          `round ${i + 1}: x = ${fmt(r.x)}, y = ${fmt(r.y)}`,
          `${fmt(r.x)} = ${fmt(r.q)} × ${fmt(r.y)} + ${fmt(r.r)}`,
          i === rounds.length - 1,
        ),
      ),
      row(`remainder 0, so the last y is the gcd`, String(g), true),
    ].join("");
    const wrap = el("div", "gc-wrap");
    wrap.append(
      resultLine(x, y, g),
      tab,
      el(
        "div",
        "gc-cap",
        `<span class="opcount cool"><span class="n">${rounds.length}</span> remainders</span> · counting down from min(x, y) would do <b>${fmt(tests)}</b> tests for the same answer`,
      ),
      el("div", "note", noteFor(x, y, g, tests, rounds.length)),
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
  label: "x, y =",
  value: key(...(CASES[4] ?? [1, 1])),
  presets: CASES.map((c) => key(...c)),
  hint: `two integers 1 to ${fmt(MAX)}; the first ${OFFICIAL} are official, ${CASES.length - OFFICIAL} are ours`,
};
const badStep = (s: string): DbgStep[] => [
  {
    line: 1,
    note: `<b>"${esc(s.trim())}"</b> is not two positive integers (1 to ${fmt(MAX)}), so there is nothing to trace. Pick a chip.`,
    done: true,
    result: "invalid",
    frames: [{ title: `gcd(${esc(s.trim())})`, vars: {}, changed: [], structs: [] }],
  },
];
const tok = (t: string, html: string) => `<span class="tok" data-t="${t}">${html}</span>`;

// ── STEP — try every divisor ─────────────────────────────────────────────────
const SRC_BRUTE = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">gcd</span>(${tok("arg", "x, y")}) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">let</span> ${tok("init", "d = Math.<span class='fn'>min</span>(x, y)")};  <span class="cm">// nothing bigger can divide the smaller number</span>`,
  },
  {
    ln: 3,
    html: `  <span class="k">while</span> (${tok("test", "x % d !== 0 || y % d !== 0")}) {`,
  },
  { ln: 4, html: `    ${tok("dec", "d--")};` },
  { ln: 5, html: `  }` },
  {
    ln: 6,
    html: `  <span class="k">return</span> ${tok("ret", "d")};  <span class="cm">// the first d that divides both</span>`,
  },
  { ln: 7, html: `}` },
];

// A long countdown would be thousands of identical test-and-decrement pairs. Show the first three failures and the
// last two, and replace the middle with ONE step that says how many tests it stands for and where d stands after.
function traceBrute(input: string): DbgStep[] {
  const p = parsePair(input);
  if (!p) return badStep(input);
  const [x, y] = p;
  const { rounds, g } = euclid(x, y);
  const m = Math.min(x, y);
  const steps: DbgStep[] = [];
  let d = m;
  const S = (line: number, note: string, ex: Extra = {}) => {
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = { x, y };
    if (line >= 2) vars["d"] = d;
    steps.push({
      line,
      note,
      focus: ex.focus,
      eval: ex.eval,
      done: ex.done,
      result: ex.done ? String(g) : undefined,
      frames: [
        {
          title: `gcd(${x}, ${y})`,
          vars,
          changed: ex.changed ?? [],
          structs: [],
          ret: ex.done ? { value: String(g) } : undefined,
        },
      ],
    });
  };
  const expr = (dd: number) => `${x} % ${dd} !== 0 || ${y} % ${dd} !== 0`;
  const why = (dd: number) =>
    x % dd !== 0
      ? `${x} % ${dd} = ${x % dd}, not 0, so ${dd} does not divide ${x}`
      : `${x} % ${dd} = 0, but ${y} % ${dd} = ${y % dd}, so ${dd} does not divide ${y}`;
  const fail = (dd: number) => {
    d = dd;
    S(3, `Test <b>d = ${fmt(dd)}</b>: ${why(dd)}. The while-test is true: keep counting down.`, {
      focus: "test",
      eval: { expr: expr(dd), val: true },
    });
    d = dd - 1;
    S(
      4,
      `Step down to <b>d = ${fmt(d)}</b> and test again. One candidate rejected, one test spent.`,
      {
        focus: "dec",
        changed: ["d"],
      },
    );
  };

  S(
    1,
    `Find the greatest common divisor of <b>${x}</b> and <b>${y}</b> by trying candidates from the top. The first number that divides both, counting down, must be the largest.`,
    { focus: "arg" },
  );
  S(
    2,
    `No number above <b>min(${x}, ${y}) = ${fmt(m)}</b> can divide the smaller one, so the countdown starts there: <code class='inl'>d = ${fmt(m)}</code>. The answer is ${fmt(m - g)} below the start, so that is how many candidates will be rejected.`,
    { focus: "init", changed: ["d"] },
  );
  const F = m - g;
  const HEAD = 3;
  const TAIL = 2;
  if (F <= HEAD + TAIL + 1) {
    for (let dd = m; dd > g; dd--) fail(dd);
  } else {
    for (let dd = m; dd > m - HEAD; dd--) fail(dd);
    const from = m - HEAD;
    const to = g + TAIL + 1;
    d = g + TAIL;
    S(
      4,
      `Candidates <b>${fmt(from)} down to ${fmt(to)}</b> fail the same test the same way: <b>${fmt(from - to + 1)}</b> more tests and decrements (omitted here so the trace stays readable). <code class='inl'>d</code> is now <b>${fmt(d)}</b>. This is the bill Euclid's remainders avoid.`,
      { focus: "dec", changed: ["d"] },
    );
    for (let dd = g + TAIL; dd > g; dd--) fail(dd);
  }
  d = g;
  S(
    3,
    `Test <b>d = ${fmt(g)}</b>: ${x} % ${g} = 0 and ${y} % ${g} = 0, so ${g} divides both. The while-test is false and the countdown ends after <b>${fmt(F + 1)}</b> tests.`,
    { focus: "test", eval: { expr: expr(g), val: false } },
  );
  S(
    6,
    `Return <b>${fmt(g)}</b>: every larger candidate was rejected on the way down, so this first hit is the greatest. It took ${fmt(F + 1)} tests; Euclid's remainders reach it in ${rounds.length}.`,
    { focus: "ret", done: true },
  );
  return steps;
}

// ── STEP — Euclid's remainders ───────────────────────────────────────────────
const SRC_EUCLID = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">gcd</span>(${tok("arg", "x, y")}) {`,
  },
  { ln: 2, html: `  <span class="k">while</span> (${tok("test", "y !== 0")}) {` },
  { ln: 3, html: `    <span class="k">const</span> ${tok("rem", "r = x % y")};` },
  { ln: 4, html: `    ${tok("shiftx", "x = y")};` },
  { ln: 5, html: `    ${tok("shifty", "y = r")};` },
  { ln: 6, html: `  }` },
  {
    ln: 7,
    html: `  <span class="k">return</span> ${tok("ret", "x")};  <span class="cm">// the last non-zero remainder</span>`,
  },
  { ln: 8, html: `}` },
];

function traceEuclid(input: string): DbgStep[] {
  const p = parsePair(input);
  if (!p) return badStep(input);
  const [x0, y0] = p;
  const { rounds, g } = euclid(x0, y0);
  const steps: DbgStep[] = [];
  let x = x0;
  let y = y0;
  let r = 0;
  let done = 0; // rounds whose remainder has been computed
  const S = (line: number, note: string, ex: Extra & { newest?: boolean } = {}) => {
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = { x, y };
    if (line >= 3 && line <= 5) vars["r"] = r;
    const structs: { label: string; items: string[]; newest?: boolean }[] = [];
    if (done > 0)
      structs.push({
        label: "x = q × y + r",
        items: rounds.slice(0, done).map((o) => `${o.x} = ${o.q} × ${o.y} + ${o.r}`),
        newest: ex.newest === true,
      });
    steps.push({
      line,
      note,
      focus: ex.focus,
      eval: ex.eval,
      done: ex.done,
      result: ex.done ? String(g) : undefined,
      frames: [
        {
          title: `gcd(${x0}, ${y0})`,
          vars,
          changed: ex.changed ?? [],
          structs,
          ret: ex.done ? { value: String(g) } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `Find the greatest common divisor of <b>${x0}</b> and <b>${y0}</b> without searching. The idea: anything that divides both x and y also divides the remainder <code class='inl'>x % y</code>, so the pair (x, y) can be replaced by the smaller pair (y, x % y) and keep every common divisor.`,
    { focus: "arg" },
  );
  rounds.forEach((o, i) => {
    S(2, `<b>y = ${o.y}</b>, not 0, so there is still a remainder to take. (Round ${i + 1}.)`, {
      focus: "test",
      eval: { expr: `${o.y} !== 0`, val: true },
    });
    r = o.r;
    done = i + 1;
    S(
      3,
      o.q === 0
        ? `<code class='inl'>${o.x} % ${o.y}</code> is <b>${o.r}</b>: ${o.x} is smaller than ${o.y}, so ${o.y} goes in 0 times and the remainder is ${o.x} itself. This round only swaps the pair.`
        : `<code class='inl'>${o.x} % ${o.y}</code>: ${o.y} goes into ${o.x} <b>${o.q}</b> time${o.q === 1 ? "" : "s"} (${o.q * o.y}), leaving <b>${o.r}</b>. Written out: ${o.x} = ${o.q} × ${o.y} + ${o.r}.`,
      { focus: "rem", changed: ["r"], newest: true },
    );
    x = o.y;
    S(
      4,
      `Slide down: x becomes the old y, <b>${x}</b>. The bigger number is dropped, because every common divisor also divides the remainder.`,
      { focus: "shiftx", changed: ["x"] },
    );
    y = o.r;
    S(
      5,
      y === 0
        ? `y becomes the remainder, <b>0</b>: ${x} divides the old pair exactly, so nothing is left to reduce.`
        : `y becomes the remainder, <b>${y}</b>. The pair is now (${x}, ${y}), both smaller than before.`,
      { focus: "shifty", changed: ["y"] },
    );
  });
  S(
    2,
    `<b>y = 0</b>, so the loop ends after <b>${rounds.length}</b> remainder${rounds.length === 1 ? "" : "s"}.`,
    {
      focus: "test",
      eval: { expr: `${y} !== 0`, val: false },
    },
  );
  S(
    7,
    `Return <b>${g}</b>, the last non-zero remainder. ${rounds.length} remainder${rounds.length === 1 ? "" : "s"}; counting down from min(${x0}, ${y0}) = ${fmt(Math.min(x0, y0))} would have spent ${fmt(bruteTests(x0, y0, g))} tests.`,
    { focus: "ret", done: true },
  );
  return steps;
}

export default {
  n: 97,
  id: "gcd",
  title: "GCD",
  dates: ["2025-11-15"],
  statement: `Given two positive integers, return their greatest common divisor (GCD): the largest number that divides evenly into both numbers without leaving a remainder. <span class="rule">Example: the divisors of <code class="inl">4</code> are 1, 2, 4 and the divisors of <code class="inl">6</code> are 1, 2, 3, 6, so <code class="inl">gcd(4, 6)</code> → <code class="inl">2</code>, the largest number in both sets.</span>`,
  variants: [
    {
      name: "Try every divisor",
      tone: "brute",
      cost: "O(min(x, y)) — one test per d",
      approach: `Count down from <code class='inl'>min(x, y)</code> and stop at the first <code class='inl'>d</code> that divides both numbers: counting from the top, the first hit is the greatest. It is correct, and the waste is plain on the chips: every candidate between the answer and the smaller number is divided into both numbers and rejected, 2,593 times for <code class='inl'>gcd(3456, 4320) = 864</code>. It passes all five official cases (the grader never times it), so the cost gap is ours to show: try <b>3456,4320</b>, then <b>99991,99989</b> (99,989 tests for an answer of 1) and <b>10,100</b>, where the countdown stops on its first test. Pairs 10,100, 89,144 and 99991,99989 are ours. Type any pair from 1 to 99,999.`,
      code: `// Count down from the smaller number; the first d that divides both is the greatest.
function gcd(x: number, y: number): number {
  let d = Math.min(x, y); // nothing bigger can divide the smaller number
  while (x % d !== 0 || y % d !== 0) d--;
  return d;
}`,
      mount: mountBrute,
    },
    {
      name: "Step: try every divisor",
      tone: "brute",
      cost: "line-by-line",
      approach: `A debugger for the countdown. Watch <code class='inl'>d</code> fall one at a time and each test reject it. A long countdown shows the first three failures and the last two, with one step standing in for all the tests between (its note says how many, and where <code class='inl'>d</code> stands after them). The default is <b>3456,4320</b>, the official case that makes it grind; <b>10,100</b> hits on the first test, and <b>13,17</b> is the official coprime pair that counts all the way to 1. The first five are official, the last three are ours. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, { source: SRC_BRUTE, trace: traceBrute, input: STEP_INPUT }),
    },
    {
      name: "Euclid's remainders",
      tone: "opt",
      cost: "O(log min(x, y)) — one remainder per round",
      approach: `Shrink the pair instead of searching: <code class='inl'>gcd(x, y) = gcd(y, x % y)</code>, because anything dividing both x and y divides <code class='inl'>x − q·y</code>, which is the remainder. Repeat until the remainder is 0; the last y is the answer. The remainder at least halves every two rounds, so the rounds are logarithmic in the smaller number, and even two five-digit coprime numbers finish in a handful. The same answers on the same five official cases: the blue counter against the red one on <b>3456,4320</b> (2 remainders against 2,593 tests) and <b>99991,99989</b> (3 against 99,989). The table shows each round as <code class='inl'>x = q × y + r</code>. If x is smaller than y the first round just swaps them.`,
      code: `// Replace (x, y) by (y, x % y) until the remainder is 0; the last y is the gcd.
function gcd(x: number, y: number): number {
  while (y !== 0) {
    const r = x % y;
    x = y;
    y = r;
  }
  return x;
}`,
      mount: mountEuclid,
    },
    {
      name: "Step: remainders",
      tone: "opt",
      cost: "line-by-line",
      approach: `The same input as the countdown trace, run as remainders. Each round is four lines: test <code class='inl'>y</code>, take <code class='inl'>x % y</code>, slide both numbers down. The struct builds <code class='inl'>x = q × y + r</code> row by row so you can see the pair shrink. Compare the step count with the countdown's on <b>3456,4320</b> (2 rounds), and on <b>99991,99989</b> (3 rounds against 99,989 tests). <b>89,144</b> is Euclid's worst case: every quotient is 1. On <b>4,6</b> the first round just swaps the pair. The first five cases are official, the last three are ours. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, { source: SRC_EUCLID, trace: traceEuclid, input: STEP_INPUT }),
    },
  ],
} satisfies Challenge;
