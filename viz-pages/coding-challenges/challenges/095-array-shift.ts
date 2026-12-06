// #95 · Array Shift — a shift of n is a shift of n mod length; one lap changes nothing.
// Two approaches, each paired with its own line-by-line step-through debugger:
//   • BRUTE — do what the words say: move the array one place, n times (front to back for a left shift, back to front
//             for a right one). The wasteful act is not stopping when the array is already back at the start: with 3
//             elements, 3 rotations change nothing, so the 4th is the first one that is not a repeat. 11 rotations
//             to learn what 2 would have shown.
//   • OPT   — jump straight there: k = ((n % len) + len) % len is the real offset (0 .. len-1, negatives wrapped to
//             the right), and the answer is arr.slice(k) followed by arr.slice(0, k). One cut, whatever n is.
// These are different mental models (simulate the motion vs. compute the destination), not one loop with a line changed.
// Honest size of the win: the work is |n| rotations against 1 slice, so it is linear in n, not in the array. The
// official shifts stop at 15, so on the official set it is 15 against 1, a constant-factor win you can see but
// would never time. It only becomes dramatic at an n the grader never sends: case 9 (ours) is 1,000,003 rotations
// against 1 slice, for the same 5 elements.
// Both pass all 5 official tests (the brute is not buggy, just patient), so the cost gap is ours to show.
// Flip the Approach toggle on case 5 to see 15 rotations against 1 slice for the same ten-element answer.
// Shortcut: the demo caps |n| at 2,000,000 so a typo cannot freeze the brute side.
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

// The 5 official freeCodeCamp cases in the grader's order, then four of ours.
//   1 [1, 2, 3], 1                  one place left: the front moves to the back
//   2 [1, 2, 3], -1                 negative shifts right: the back moves to the front
//   3 [alpha, bravo, charlie], 5    n is bigger than the length: 5 mod 3 = 2
//   4 [alpha, bravo, charlie], -11  negative AND bigger than the length: -11 mod 3 wraps to 1 left
//   5 [0 .. 9], 15                  ten elements, 15 rotations for the brute against one cut at 5
//   6 [1, 2, 3, 4], 0               ours: n = 0, the brute does nothing and so does the slice (k = 0)
//   7 [1, 2, 3], 6                  ours: exactly two laps, so the answer is the input and the brute spent 6 rotations on it
//   8 [7], -4                       ours: one element, every shift is the identity
//   9 [a, b, c, d, e], 1000003      ours: the brute's 1,000,003 rotations against one slice at k = 3 (demo only: too long to trace)
const CASES: { a: string[]; n: number; want?: string[] }[] = [
  { a: ["1", "2", "3"], n: 1, want: ["2", "3", "1"] },
  { a: ["1", "2", "3"], n: -1, want: ["3", "1", "2"] },
  { a: ["alpha", "bravo", "charlie"], n: 5, want: ["charlie", "alpha", "bravo"] },
  { a: ["alpha", "bravo", "charlie"], n: -11, want: ["bravo", "charlie", "alpha"] },
  {
    a: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"],
    n: 15,
    want: ["5", "6", "7", "8", "9", "0", "1", "2", "3", "4"],
  },
  { a: ["1", "2", "3", "4"], n: 0 },
  { a: ["1", "2", "3"], n: 6 },
  { a: ["7"], n: -4 },
  { a: ["a", "b", "c", "d", "e"], n: 1000003 },
];
const OFFICIAL = 5; // CASES[0..4] are freeCodeCamp's; the rest are ours.
const MAXN = 2_000_000; // demo cap on |n|
// The step-throughs take every case whose rotation count fits on a page; case 9 is demo-only.
const STEP_CASES = CASES.filter((c) => Math.abs(c.n) <= 20);

const lit = (x: string) => (/^-?\d+(\.\d+)?$/u.test(x) ? x : JSON.stringify(x));
const show = (a: string[]) => `[${a.map(lit).join(", ")}]`;
const fmt = (n: number) => n.toLocaleString("en-US");
const offset = (n: number, len: number) => ((n % len) + len) % len;

// Brute: one rotation at a time. `states` keeps the first few so the demo can show them.
function brute(a: string[], n: number) {
  const out = [...a];
  const states: string[][] = [];
  if (out.length === 0) return { out, states };
  for (let i = 0; i < Math.abs(n); i++) {
    if (n > 0) out.push(out.shift() ?? "");
    else out.unshift(out.pop() ?? "");
    if (states.length < 5) states.push([...out]);
  }
  return { out, states };
}
const slice = (a: string[], n: number) => {
  if (a.length === 0) return { k: 0, head: [], tail: [], out: [] as string[] };
  const k = offset(n, a.length);
  return { k, head: a.slice(k), tail: a.slice(0, k), out: [...a.slice(k), ...a.slice(0, k)] };
};

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .as-wrap { display:flex; flex-direction:column; gap:10px; margin-top:10px; }
    .as-row { display:flex; flex-wrap:wrap; gap:4px; align-items:center; }
    .as-cap { font:11px var(--mono); color:var(--muted); min-width:92px; }
    .as-t { min-width:30px; text-align:center; font:700 13px var(--mono); padding:5px 8px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); }
    .as-t.h { border-color:var(--accent); color:var(--accent); }
    .as-t.t { border-color:var(--good); color:var(--good); }
    .as-more { font:12px var(--mono); color:var(--muted); padding:2px 0 2px 100px; }
    .as-tab { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:4px 16px; font:13px var(--mono); padding:8px 12px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); }
    .as-tab .k { color:var(--muted); }
    .as-tab .v { color:var(--text); text-align:right; }
    .as-tab .v.hit { color:var(--accent); font-weight:700; }
  `,
    ),
  );
}

// Array field + shift field + a chip per case; `render` receives the parsed input and fills `out`.
function controls(host: HTMLElement, render: (a: string[], n: number, out: HTMLElement) => void) {
  ensureStyle();
  const ctl = el("div", "controls");
  const ai = el("input");
  ai.type = "text";
  ai.value = (CASES[4]?.a ?? []).join(",");
  ai.style.width = "260px";
  const ni = el("input");
  ni.type = "number";
  ni.value = String(CASES[4]?.n ?? 0);
  ni.style.width = "100px";
  ctl.append(
    el("span", "ctl-label", "arr ="),
    ai,
    el("span", "ctl-label", "n ="),
    ni,
    el("span", "muted", `comma-separated; |n| up to ${fmt(MAXN)}`),
  );
  const pre = el("div", "controls");
  CASES.forEach((cs, i) => {
    const b = el("button", "chip", `${i + 1}`);
    b.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    b.addEventListener("click", () => {
      ai.value = cs.a.join(",");
      ni.value = String(cs.n);
      go();
    });
    pre.append(b);
  });
  const out = el("div");
  host.append(ctl, pre, out);
  ai.addEventListener("input", go);
  ni.addEventListener("input", go);
  go();
  function go() {
    out.innerHTML = "";
    const a = ai.value
      .split(",")
      .map((x) => x.trim())
      .filter((x) => x !== "");
    const n = Math.max(-MAXN, Math.min(MAXN, Math.trunc(Number(ni.value) || 0)));
    render(a, n, out);
  }
}

function row(cap: string, items: string[], cls = "") {
  const r = el("div", "as-row");
  r.append(el("span", "as-cap", cap));
  for (const x of items) r.append(el("span", `as-t ${cls}`, esc(x)));
  return r;
}

function resultLine(a: string[], n: number, res: string[]) {
  const same = (x: string[] | undefined) =>
    x !== undefined && x.join("\u0000") === res.join("\u0000");
  const i = CASES.findIndex((c) => c.a.join("\u0000") === a.join("\u0000") && c.n === n);
  const want = i >= 0 && i < OFFICIAL ? CASES[i]?.want : undefined;
  const line = el("div", "result-line");
  line.append(
    el(
      "span",
      `badge ${want === undefined || same(want) ? "ok" : "no"}`,
      esc(`shiftArray(${show(a)}, ${n}) → ${show(res)}`),
    ),
  );
  if (want !== undefined) line.append(el("span", "more", "matches freeCodeCamp's expected output"));
  return line;
}

// What did THIS input exercise?
function noteFor(a: string[], n: number) {
  const len = a.length;
  if (len === 0)
    return "An empty array has nothing to shift: both sides return it as it is (the slice side would otherwise divide by zero).";
  const k = offset(n, len);
  const bits = [
    `${n === 0 ? "No shift" : n > 0 ? `A shift of ${fmt(n)} to the left` : `A shift of ${fmt(-n)} to the right`} is the same as moving <b>${k}</b> to the left, because ${len} places is a full lap.`,
  ];
  if (k === 0 && n !== 0)
    bits.push(
      `${fmt(Math.abs(n))} is a multiple of ${len}, so the array comes back unchanged: ${fmt(Math.abs(n))} rotations for nothing.`,
    );
  else if (Math.abs(n) >= len)
    bits.push(
      `|n| is at least the length, so the extra laps repeat what the first ${len} rotations already did.`,
    );
  if (n < 0 && k !== 0)
    bits.push(
      `A right shift by ${fmt(-n)} is a left shift by ${len} − ${-n % len || len}, which is where the negative-number wrap in <code class='inl'>k</code> comes from.`,
    );
  return bits.join(" ");
}

// ── DEMO — rotate one step at a time ─────────────────────────────────────────
function mountBrute(host: HTMLElement) {
  controls(host, (a, n, out) => {
    const { out: res, states } = brute(a, n);
    const wrap = el("div", "as-wrap");
    wrap.append(resultLine(a, n, res), row("start", a));
    states.forEach((s, i) =>
      wrap.append(
        row(`rotation ${i + 1}`, s, i === states.length - 1 && Math.abs(n) <= 5 ? "h" : ""),
      ),
    );
    const total = Math.abs(n);
    if (total > states.length)
      wrap.append(
        el(
          "div",
          "as-more",
          `… ${fmt(total - states.length)} more rotation${total - states.length === 1 ? "" : "s"} …`,
        ),
        row(`rotation ${fmt(total)}`, res, "h"),
      );
    wrap.append(
      el(
        "div",
        "as-row",
        `<span class="opcount hot"><span class="n">${fmt(total)}</span> rotations</span><span class="muted">${a.length > 0 ? `a jump to the offset would do <b>1</b> slice for the same answer` : ""}</span>`,
      ),
      el("div", "note", noteFor(a, n)),
    );
    out.append(wrap);
  });
}

// ── DEMO — slice at n mod length ─────────────────────────────────────────────
function mountSlice(host: HTMLElement) {
  controls(host, (a, n, out) => {
    const { k, head, tail, out: res } = slice(a, n);
    const wrap = el("div", "as-wrap");
    wrap.append(resultLine(a, n, res));
    const len = a.length;
    if (len > 0) {
      const r = n % len;
      const kv = (key: string, v: string, hit = false) =>
        `<span class="k">${key}</span><span class="v${hit ? " hit" : ""}">${v}</span>`;
      const tab = el("div", "as-tab");
      tab.innerHTML = [
        kv(`n % ${len}`, `${fmt(n)} % ${len} = ${r}`),
        kv(
          `+ ${len}, then % ${len} (so a negative wraps to the right)`,
          `(${r} + ${len}) % ${len} = ${k}`,
        ),
        kv("k, the real left shift", String(k), true),
      ].join("");
      wrap.append(
        tab,
        row("start", a),
        row(`slice(${k})`, head, "h"),
        row(`slice(0, ${k})`, tail, "t"),
        row("joined", res),
      );
    }
    wrap.append(
      el(
        "div",
        "as-row",
        `<span class="opcount cool"><span class="n">1</span> slice</span><span class="muted">${len ? `stepping would do <b>${fmt(Math.abs(n))}</b> rotation${Math.abs(n) === 1 ? "" : "s"} for the same answer` : ""}</span>`,
      ),
      el("div", "note", noteFor(a, n)),
    );
    out.append(wrap);
  });
}

// ── STEP — shared plumbing ───────────────────────────────────────────────────
const STEP_INPUT = {
  label: "case =",
  value: 5,
  min: 1,
  max: STEP_CASES.length,
  presets: STEP_CASES.map((_, i) => i + 1),
  hint: `1-${STEP_CASES.length}: 1-${OFFICIAL} official, ${STEP_CASES.length - OFFICIAL} ours (case ${CASES.length} is in the demo only)`,
};
const stepCase = (idx: number) => {
  const c = STEP_CASES[Math.max(1, Math.min(STEP_CASES.length, idx)) - 1];
  if (!c) throw new Error("no case");
  return c;
};
const tok = (t: string, html: string) => `<span class="tok" data-t="${t}">${html}</span>`;

// ── STEP — rotate one step at a time ─────────────────────────────────────────
const SRC_BRUTE = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">shiftArray</span>(${tok("arg", "arr, n")}) {`,
  },
  { ln: 2, html: `  <span class="k">const</span> ${tok("out", "out")} = [...arr];` },
  {
    ln: 3,
    html: `  <span class="k">if</span> (${tok("empty", "out.length === 0")}) <span class="k">return</span> out;`,
  },
  {
    ln: 4,
    html: `  <span class="k">for</span> (<span class="k">let</span> ${tok("i", "i")} = 0; ${tok("test", "i &lt; Math.abs(n)")}; i++) {`,
  },
  {
    ln: 5,
    html: `    <span class="k">if</span> (${tok("dir", "n &gt; 0")}) out.<span class="fn">push</span>(${tok("left", "out.<span class='fn'>shift</span>()")});`,
  },
  {
    ln: 6,
    html: `    <span class="k">else</span> out.<span class="fn">unshift</span>(${tok("right", "out.<span class='fn'>pop</span>()")});`,
  },
  { ln: 7, html: `  }` },
  { ln: 8, html: `  <span class="k">return</span> ${tok("ret", "out")};` },
  { ln: 9, html: `}` },
];

function traceBrute(idx: number) {
  const cs = stepCase(idx);
  const { a, n } = cs;
  const total = Math.abs(n);
  const final = show(brute(a, n).out);
  const steps: DbgStep[] = [];

  const S = (
    line: number,
    note: string,
    x: {
      focus?: string;
      eval?: { expr: string; val: boolean };
      done?: boolean;
      cur?: string[]; // the working copy, `out`
      i?: number; // loop counter
      moved?: boolean; // `out` just changed
    } = {},
  ) => {
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = { arr: show(a), n };
    if (line >= 4 && line <= 6 && x.i !== undefined) vars["i"] = x.i;
    const structs: { label: string; items: string[]; newest?: boolean }[] = [];
    if (line >= 2) structs.push({ label: "out", items: x.cur ?? a, newest: x.moved === true });
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? final : undefined,
      frames: [
        {
          title: `shiftArray(${show(a)}, ${n})`,
          vars,
          changed: x.i !== undefined && line === 4 ? ["i"] : [],
          structs,
          ret: x.done ? { value: final } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `An array of ${a.length} and a shift of <b>${n}</b> come in. The plan is to do exactly what the words say: ${n === 0 ? "a shift of 0 means no moves at all" : `move the array one place ${n > 0 ? "left" : "right"}, ${total} time${total === 1 ? "" : "s"}`}.`,
    { focus: "arg" },
  );
  S(
    2,
    `Work on a copy so the caller's array is left alone. <code class='inl'>out</code> starts as ${show(a)}.`,
    {
      focus: "out",
      cur: a,
    },
  );
  S(
    3,
    `The array is not empty, so there is something to rotate. (An empty one would be returned as it is: rotating it would push <code class='inl'>undefined</code>.)`,
    {
      focus: "empty",
      cur: a,
      eval: { expr: "out.length === 0", val: false },
    },
  );
  let cur = [...a];
  for (let i = 0; i < total; i++) {
    S(
      4,
      `Rotation <b>${i + 1}</b> of ${total}. The loop runs <code class='inl'>|n|</code> times and never asks whether the array has already come back round${i >= a.length ? `: this is rotation ${i + 1} on ${a.length} elements, so it is repeating a lap already done` : ""}.`,
      { focus: "test", cur: [...cur], i, eval: { expr: `${i} < ${total}`, val: true } },
    );
    if (n > 0) {
      cur = [...cur.slice(1), ...cur.slice(0, 1)];
      S(
        5,
        `n is positive, so shift left: the front <b>${esc(cur.at(-1) ?? "")}</b> comes off with <code class='inl'>shift()</code> and goes to the back with <code class='inl'>push</code>. <code class='inl'>out</code> is now ${esc(show(cur))}.`,
        { focus: "left", cur: [...cur], i, moved: true, eval: { expr: "n > 0", val: true } },
      );
    } else {
      S(5, `n is negative, so the left shift is not taken.`, {
        focus: "dir",
        cur: [...cur],
        i,
        eval: { expr: "n > 0", val: false },
      });
      cur = [...cur.slice(-1), ...cur.slice(0, -1)];
      S(
        6,
        `Shift right: the back <b>${esc(cur[0] ?? "")}</b> comes off with <code class='inl'>pop()</code> and goes to the front with <code class='inl'>unshift</code>. <code class='inl'>out</code> is now ${esc(show(cur))}.`,
        { focus: "right", cur: [...cur], i, moved: true },
      );
    }
  }
  S(
    4,
    `<code class='inl'>i</code> has reached ${total}, so the loop test fails and it ends${total === 0 ? " before it ever started: a shift of 0 needs no rotation" : ""}.`,
    { focus: "test", cur: [...cur], i: total, eval: { expr: `${total} < ${total}`, val: false } },
  );
  S(
    8,
    `The answer is <b>${esc(final)}</b>, after ${total} rotation${total === 1 ? "" : "s"}.${
      total >= a.length && a.length > 0
        ? ` Only ${total % a.length} of them mattered: every ${a.length} rotations bring the array back to where it began, and the slice approach computes that offset directly.`
        : ""
    }`,
    { focus: "ret", cur: [...cur], done: true },
  );
  return steps;
}

// ── STEP — slice at n mod length ─────────────────────────────────────────────
const SRC_SLICE = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">shiftArray</span>(${tok("arg", "arr, n")}) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">if</span> (${tok("empty", "arr.length === 0")}) <span class="k">return</span> [];`,
  },
  {
    ln: 3,
    html: `  <span class="k">const</span> ${tok("k", "k")} = ${tok("mod", "((n % arr.length) + arr.length) % arr.length")};`,
  },
  {
    ln: 4,
    html: `  <span class="k">const</span> ${tok("head", "head")} = arr.<span class="fn">slice</span>(k);`,
  },
  {
    ln: 5,
    html: `  <span class="k">const</span> ${tok("tail", "tail")} = arr.<span class="fn">slice</span>(<span class="st">0</span>, k);`,
  },
  { ln: 6, html: `  <span class="k">return</span> ${tok("ret", "[...head, ...tail]")};` },
  { ln: 7, html: `}` },
];

function traceSlice(idx: number) {
  const cs = stepCase(idx);
  const { a, n } = cs;
  const { k, head, tail, out } = slice(a, n);
  const final = show(out);
  const len = a.length;
  const steps: DbgStep[] = [];

  const S = (
    line: number,
    note: string,
    x: {
      focus?: string;
      eval?: { expr: string; val: boolean };
      done?: boolean;
      changed?: string[];
    } = {},
  ) => {
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = { n };
    if (line >= 3) vars["k"] = k;
    const structs: { label: string; items: string[]; newest?: boolean }[] = [
      { label: "arr", items: a },
    ];
    if (line >= 4) structs.push({ label: "head", items: head, newest: line === 4 });
    if (line >= 5) structs.push({ label: "tail", items: tail, newest: line === 5 });
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? final : undefined,
      frames: [
        {
          title: `shiftArray(${show(a)}, ${n})`,
          vars,
          changed: x.changed ?? [],
          structs,
          ret: x.done ? { value: final } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `An array of ${len} and a shift of <b>${n}</b> come in. Shifting by ${len} puts everything back, so only <code class='inl'>n</code> modulo ${len} can matter. Work out that offset once, then cut.`,
    { focus: "arg" },
  );
  S(
    2,
    `The array is not empty, so there is a length to take the remainder of. (An empty one is returned straight away; <code class='inl'>n % 0</code> is NaN.)`,
    {
      focus: "empty",
      eval: { expr: "arr.length === 0", val: false },
    },
  );
  const r = n % len;
  S(
    3,
    `<code class='inl'>${n} % ${len}</code> is <b>${r}</b>${r < 0 ? " (JavaScript keeps the sign of n, so a right shift gives a negative remainder)" : " (whole laps are thrown away)"}. Adding ${len} makes it ${r + len}, never negative, and <code class='inl'>% ${len}</code> again folds a full lap back to 0: <b>k = ${k}</b>. That one line replaces ${fmt(Math.abs(n))} rotation${Math.abs(n) === 1 ? "" : "s"}.`,
    { focus: "mod", changed: ["k"] },
  );
  S(
    4,
    `<code class='inl'>slice(${k})</code> keeps everything from index ${k} on: <b>${esc(show(head))}</b>. These are the elements that end up at the front.`,
    { focus: "head" },
  );
  S(
    5,
    `<code class='inl'>slice(0, ${k})</code> is the ${k} elements that were shifted off the front: <b>${esc(show(tail))}</b>. They wrap round to the back.`,
    { focus: "tail" },
  );
  S(
    6,
    `Head then tail: <b>${esc(final)}</b>. Six steps and one slice pair, whatever n is; the one-at-a-time version needed ${fmt(Math.abs(n))} rotation${Math.abs(n) === 1 ? "" : "s"} for this input.`,
    { focus: "ret", done: true },
  );
  return steps;
}
export default {
  n: 95,
  id: "array-shift",
  title: "Array Shift",
  dates: ["2025-11-13"],
  statement: `Given an array and an integer representing how many positions to shift the array, return the shifted array. <ul><li>A positive integer shifts the array to the left.</li><li>A negative integer shifts the array to the right.</li><li>The shift wraps around the array.</li></ul> <span class="rule">Example: <code class="inl">shiftArray([1, 2, 3], 1)</code> → <code class="inl">[2, 3, 1]</code>: shift 1 to the left.</span>`,
  variants: [
    {
      name: "Rotate one step at a time",
      tone: "brute",
      cost: "O(|n| · len) — one rotation per unit of n",
      approach: `Do what the words say: move the array one place, <code class='inl'>|n|</code> times, the front to the back for a left shift and the back to the front for a right one. The first rotations are laid out row by row; the counter is the total. The waste is never noticing a full lap: on 3 elements, rotations 4, 5 and 6 only repeat 1, 2 and 3, and on case <b>5</b> the brute spends 15 rotations to reach what one cut at 5 gives. It passes all five official cases (the grader sends shifts of at most 15), so the cost gap is ours to show: <b>case 7</b> is two whole laps and ends where it began, and <b>case 9</b> is 1,000,003 rotations of five elements. Cases 1 to 5 are freeCodeCamp's; 6 to 9 are ours. Edit the array or the shift.`,
      code: `// Move the array one place, |n| times: front to back for a left shift, back to front for a right one.
function shiftArray<T>(arr: T[], n: number): T[] {
  const out = [...arr];
  if (out.length === 0) return out;
  for (let i = 0; i < Math.abs(n); i++) {
    if (n > 0) out.push(out.shift()!);   // left: the front goes to the back
    else out.unshift(out.pop()!);        // right: the back goes to the front
  }
  return out;
}`,
      mount: mountBrute,
    },
    {
      name: "Step: rotate one at a time",
      tone: "brute",
      cost: "line-by-line",
      approach: `A debugger for the rotation loop. Each pass tests <code class='inl'>i &lt; |n|</code>, picks a direction, and moves one element, so a shift of 15 on ten elements takes about thirty steps. Start on <b>case 5</b>, then compare <b>case 4</b> (-11 on three elements: the right-shift branch takes three steps per rotation) and <b>case 7</b>, where six rotations end on the array you started with. The first five cases are official, the last three are ours (case 9, the million-rotation one, is in the demo only). Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, { source: SRC_BRUTE, trace: traceBrute, input: STEP_INPUT }),
    },
    {
      name: "Slice at n mod length",
      tone: "opt",
      cost: "O(len) — one slice, whatever n is",
      approach: `Compute where the array ends up instead of walking it there. Shifting by the array's length changes nothing, so the real left shift is <code class='inl'>k = ((n % len) + len) % len</code>: the first <code class='inl'>%</code> drops whole laps, the <code class='inl'>+ len</code> lifts a negative remainder into range (a right shift is a left shift by the rest of the lap), and the second <code class='inl'>%</code> catches the full-lap case. The answer is the part from index k, then the part before it. Same answers on all five official cases, in one operation: the blue counter against the red one on <b>case 5</b>, and then <b>case 9</b>, where a shift of 1,000,003 costs exactly as much as a shift of 1. The table lays out the arithmetic for whatever you type.`,
      code: `// The real shift is n modulo the length; cut there and swap the two halves.
function shiftArray<T>(arr: T[], n: number): T[] {
  if (arr.length === 0) return [];
  const k = ((n % arr.length) + arr.length) % arr.length;   // 0 .. len-1; a negative n wraps to the right
  return [...arr.slice(k), ...arr.slice(0, k)];
}`,
      mount: mountSlice,
    },
    {
      name: "Step: slice at the offset",
      tone: "opt",
      cost: "line-by-line",
      approach: `The same input as the rotation trace, run as a cut. Six steps: the guard, the offset <code class='inl'>k</code>, the two slices, the join. Compare the step count with the loop's on <b>case 5</b> (6 against about 35). On <b>case 4</b> (-11 on three elements) watch line 3: <code class='inl'>-11 % 3</code> is <b>-2</b>, not 1, because JavaScript's remainder keeps the sign, and the <code class='inl'>+ len</code> is what turns it into the right offset. The first five cases are official, the last three are ours. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, { source: SRC_SLICE, trace: traceSlice, input: STEP_INPUT }),
    },
  ],
} satisfies Challenge;
