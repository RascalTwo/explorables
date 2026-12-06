// #107 · FizzBuzz — test the most specific rule first: 15 is a multiple of both 3 and 5.
// The three rules overlap. 15 is a multiple of 3 AND of 5, so the rules are not three independent cases but a ladder, and
// the order of the rungs is the whole problem: ask `i % 15` first. Ask `i % 3` first and every multiple of 15 answers
// "Fizz", the "FizzBuzz" branch can never run, and the first wrong cell is the 15th. fizzBuzz(8) and fizzBuzz(4) pass
// either way, so the grader's small cases hide it; fizzBuzz(20) and fizzBuzz(50) are where it shows (they hold 15, 30, 45).
// The sibling is #108 (BuzzFizz), which is this problem run backwards: it is handed a finished sequence and decides
// whether this function could have produced it.
// ONE approach, deliberately. Building the word instead (s = ""; if (i % 3 === 0) s += "Fizz"; if (i % 5 === 0) s += "Buzz";
// push(s || i)) is the same loop with the 15 branch spelled as two appends: same answer, same one pass, and no cost
// difference to show on screen, so it is two spellings of one approach (CONTRIBUTING Tier 3 §2). The prose names it.
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

type Cell = number | string;

// Demo input: n from 1 to 100 (a board of up to 100 cells). The step-through stops at 50 so its trace stays at 235 steps or fewer.
//   2  4  8  20  50   the 5 official freeCodeCamp cases, in the grader's order (2: no word yet; 4: first Fizz;
//                     8: first Buzz and the second Fizz; 20: first FizzBuzz, at 15; 50: three of them, 15, 30, 45)
//   1                 ours: the smallest input, nothing is replaced
//   15                ours: ends on the first FizzBuzz, so a wrong test order shows up in the very last cell
const CASES = [2, 4, 8, 20, 50, 1, 15];
const OFFICIAL = 5; // CASES[0..4] are freeCodeCamp's; the rest are ours.
const MAX = 100;
const STEP_MAX = 50;
// All four smaller official outputs are prefixes of this one, so one literal covers every official case.
const WANT50: Cell[] = [
  1,
  2,
  "Fizz",
  4,
  "Buzz",
  "Fizz",
  7,
  8,
  "Fizz",
  "Buzz",
  11,
  "Fizz",
  13,
  14,
  "FizzBuzz",
  16,
  17,
  "Fizz",
  19,
  "Buzz",
  "Fizz",
  22,
  23,
  "Fizz",
  "Buzz",
  26,
  "Fizz",
  28,
  29,
  "FizzBuzz",
  31,
  32,
  "Fizz",
  34,
  "Buzz",
  "Fizz",
  37,
  38,
  "Fizz",
  "Buzz",
  41,
  "Fizz",
  43,
  44,
  "FizzBuzz",
  46,
  47,
  "Fizz",
  49,
  "Buzz",
];

const cell = (i: number): Cell =>
  i % 15 === 0 ? "FizzBuzz" : i % 3 === 0 ? "Fizz" : i % 5 === 0 ? "Buzz" : i;
const fizzBuzz = (n: number): Cell[] => Array.from({ length: n }, (_, k) => cell(k + 1));

function parseN(s: string, max: number): number | null {
  const t = s.trim();
  if (!/^\d{1,3}$/u.test(t)) return null;
  const n = Number(t);
  return n < 1 || n > max ? null : n;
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
    .fz-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .fz-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(74px, 1fr)); gap:5px; }
    .fz-c { border:1px solid var(--border); background:var(--panel-2); border-radius:8px; padding:4px 4px 6px; text-align:center; font:700 12px var(--mono); color:var(--muted); position:relative; }
    .fz-c small { display:block; font:10px var(--mono); color:var(--muted); opacity:.8; }
    .fz-c.fizz { border-color:var(--accent); color:var(--accent); }
    .fz-c.buzz { border-color:var(--warn); color:var(--warn); }
    .fz-c.both { border-color:var(--good); color:var(--good); background:var(--panel); }
    .fz-c.slip { outline:2px dashed var(--danger); outline-offset:1px; }
    .fz-tally { display:flex; flex-wrap:wrap; gap:6px; font:12px var(--mono); color:var(--muted); }
    .fz-tally b { color:var(--text); }
    .fz-r { font:12px var(--mono); padding:5px 10px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); align-self:flex-start; }
    .fz-r.hot { border-color:var(--danger); color:var(--danger); }
    .fz-r b { color:var(--text); }
    .fz-r.hot b { color:var(--danger); }
  `,
    ),
  );
}

// What did THIS input exercise?
function noteFor(n: number) {
  if (n < 3)
    return `Nothing here is a multiple of 3 or 5, so the output is just <b>1..${n}</b> unchanged: the loop runs and every test falls through to the last branch.`;
  if (n < 5) return `The first <b>Fizz</b> lands on 3. No multiple of 5 yet, so no Buzz.`;
  if (n < 10)
    return `<b>Buzz</b> lands on 5${n >= 6 ? ", and a second Fizz on 6" : ""}. Both words appear but never together: the first number that is both is 15.`;
  if (n < 15)
    return `Both words are in play but no number carries both yet: the first multiple of 15 is <b>15</b>, so a wrong test order still passes here.`;
  if (n === 15)
    return `The last cell is <b>15</b>, the first number that is a multiple of both 3 and 5. It is the only one in the board that tells the right order from the wrong one: test <code class='inl'>i % 3</code> first and it prints "Fizz".`;
  return `Multiples of 15 (${Array.from({ length: Math.floor(n / 15) }, (_, k) => (k + 1) * 15).join(", ")}) carry <b>both</b> words. They are exactly the cells where the order of the tests matters.`;
}

// ── DEMO — the board and the wrong test order ────────────────────────────────
function mount(host: HTMLElement) {
  ensureStyle();
  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "text";
  inp.inputMode = "numeric";
  inp.value = String(CASES[3]);
  inp.style.width = "70px";
  inp.maxLength = 3;
  ctl.append(el("span", "ctl-label", "n ="), inp, el("span", "muted", `1 to ${MAX}`));
  const pre = el("div", "controls");
  CASES.forEach((v, i) => {
    const c = el("button", "chip", String(v));
    c.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    c.addEventListener("click", () => {
      inp.value = String(v);
      render();
    });
    pre.append(c);
  });
  const out = el("div");
  host.append(ctl, pre, out);
  inp.addEventListener("input", render);
  render();

  function render() {
    out.innerHTML = "";
    const n = parseN(inp.value, MAX);
    if (n === null) {
      const line = el("div", "result-line");
      line.append(el("span", "badge no", `"${esc(inp.value.trim())}" is not a count`));
      line.append(el("span", "more", `needs a whole number from 1 to ${MAX}`));
      out.append(line);
      return;
    }
    const res = fizzBuzz(n);
    const wrap = el("div", "fz-wrap");

    const official = n <= WANT50.length && res.every((v, k) => v === WANT50[k]);
    const line = el("div", "result-line");
    line.append(
      el(
        "span",
        `badge ${n > WANT50.length || official ? "ok" : "no"}`,
        `fizzBuzz(${n}) → ${n} item${n === 1 ? "" : "s"}, ends on ${esc(JSON.stringify(res[n - 1]))}`,
      ),
    );
    if (CASES.includes(n) && CASES.indexOf(n) < OFFICIAL)
      line.append(el("span", "more", "matches freeCodeCamp's expected output"));
    wrap.append(line);

    const slips = Math.floor(n / 15);
    const grid = el("div", "fz-grid");
    res.forEach((v, k) => {
      const i = k + 1;
      const kind = v === "FizzBuzz" ? "both" : v === "Fizz" ? "fizz" : v === "Buzz" ? "buzz" : "";
      grid.append(
        el(
          "div",
          `fz-c ${kind}${i % 15 === 0 ? " slip" : ""}`,
          `<small>${i}</small>${esc(String(v))}`,
        ),
      );
    });
    wrap.append(grid);

    const fizzes = Math.floor(n / 3) - slips;
    const buzzes = Math.floor(n / 5) - slips;
    wrap.append(
      el(
        "div",
        "fz-tally",
        `<span><b>${fizzes}</b> Fizz</span><span><b>${buzzes}</b> Buzz</span><span><b>${slips}</b> FizzBuzz</span><span><b>${n - fizzes - buzzes - slips}</b> plain</span>`,
      ),
    );

    wrap.append(
      el(
        "div",
        `fz-r${slips ? " hot" : ""}`,
        slips
          ? `<code class='inl'>i % 3</code> tested first: the ${slips === 1 ? "dashed cell" : `${slips} dashed cells`} (<b>${Array.from({ length: slips }, (_, k) => (k + 1) * 15).join(", ")}</b>) would read "Fizz" instead of "FizzBuzz" ✗`
          : `<code class='inl'>i % 3</code> tested first: no multiple of 15 up to ${n}, so the wrong order gives the same output here (by luck)`,
      ),
    );
    wrap.append(el("div", "note", noteFor(n)));
    out.append(wrap);
  }
}

// ── STEP — one pass, the 15 test first ───────────────────────────────────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">fizzBuzz</span>(<span class="tok" data-t="arg">n</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> <span class="tok" data-t="res">result = []</span>;`,
  },
  {
    ln: 3,
    html: `  <span class="k">for</span> (<span class="k">let</span> <span class="tok" data-t="loop">i = 1; i &lt;= n; i++</span>) {`,
  },
  {
    ln: 4,
    html: `    <span class="k">if</span> (<span class="tok" data-t="t15">i % 15 === 0</span>) {`,
  },
  {
    ln: 5,
    html: `      result.<span class="fn">push</span>(<span class="tok" data-t="push"><span class="st">"FizzBuzz"</span></span>);`,
  },
  {
    ln: 6,
    html: `    } <span class="k">else if</span> (<span class="tok" data-t="t3">i % 3 === 0</span>) {`,
  },
  {
    ln: 7,
    html: `      result.<span class="fn">push</span>(<span class="tok" data-t="push"><span class="st">"Fizz"</span></span>);`,
  },
  {
    ln: 8,
    html: `    } <span class="k">else if</span> (<span class="tok" data-t="t5">i % 5 === 0</span>) {`,
  },
  {
    ln: 9,
    html: `      result.<span class="fn">push</span>(<span class="tok" data-t="push"><span class="st">"Buzz"</span></span>);`,
  },
  { ln: 10, html: `    } <span class="k">else</span> {` },
  {
    ln: 11,
    html: `      result.<span class="fn">push</span>(<span class="tok" data-t="push">i</span>);`,
  },
  { ln: 12, html: `    }` },
  { ln: 13, html: `  }` },
  {
    ln: 14,
    html: `  <span class="k">return</span> <span class="tok" data-t="ret">result</span>;`,
  },
  { ln: 15, html: `}` },
];

function trace(input: number): DbgStep[] {
  const n = Math.min(Math.max(Math.floor(input), 1), STEP_MAX);
  const result: Cell[] = [];
  let i = 0;
  let inLoop = false; // `let i` belongs to the for; it leaves scope with the loop
  let started = false; // `const result` exists from line 2
  const steps: DbgStep[] = [];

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
    // A name (and a struct) appears only once the line that creates it has run.
    const vars: Record<string, unknown> = { n };
    if (inLoop) vars["i"] = i;
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? JSON.stringify(result) : undefined,
      frames: [
        {
          title: `fizzBuzz(${n})`,
          vars,
          changed: x.changed ?? [],
          structs: started ? [{ label: "result", items: [...result], newest: true }] : [],
          ret: x.done ? { value: `${result.length} items` } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `Build the list <b>1..${n}</b>, swapping in words. The three rules overlap at 15, so the order of the tests will matter.`,
    { focus: "arg" },
  );
  started = true;
  S(
    2,
    `Start with an empty list; each pass of the loop pushes exactly <b>one</b> item, so it ends with <b>${n}</b>.`,
    { focus: "res", changed: ["result"] },
  );

  const push = (line: number, v: Cell, why: string) => {
    result.push(v);
    S(line, why, { focus: "push", changed: ["result"] });
  };

  for (i = 1; i <= n; i++) {
    inLoop = true;
    S(
      3,
      i === 1
        ? `<b>i = 1</b>: the loop starts at 1, not 0, and the test <code class='inl'>i &lt;= n</code> is true (1 &lt;= ${n}).`
        : `<code class='inl'>i++</code> makes it <b>${i}</b>; ${i} &lt;= ${n} is still true, so another pass.`,
      { focus: "loop", changed: ["i"] },
    );
    const m15 = i % 15 === 0;
    S(
      4,
      m15
        ? `<b>${i} % 15 = 0</b>: a multiple of both 3 and 5. This test comes <b>first</b> precisely because ${i} would also pass the next two.`
        : `${i} % 15 = ${i % 15}, not 0, so ${i} is not a multiple of both. Only now is it safe to ask about 3 and 5 separately.`,
      { focus: "t15", eval: { expr: `${i} % 15 === 0`, val: m15 } },
    );
    if (m15) {
      push(
        5,
        "FizzBuzz",
        `Push <b>"FizzBuzz"</b>. Had <code class='inl'>i % 3</code> been tested first, ${i} would have taken <b>"Fizz"</b> and the Buzz would be lost.`,
      );
      continue;
    }
    const m3 = i % 3 === 0;
    S(
      6,
      m3
        ? `<b>${i} % 3 = 0</b>: a multiple of 3 (and, having failed the 15 test, not of 5).`
        : `${i} % 3 = ${i % 3}, not 0: not a multiple of 3.`,
      { focus: "t3", eval: { expr: `${i} % 3 === 0`, val: m3 } },
    );
    if (m3) {
      push(7, "Fizz", `Push <b>"Fizz"</b>.`);
      continue;
    }
    const m5 = i % 5 === 0;
    S(
      8,
      m5
        ? `<b>${i} % 5 = 0</b>: a multiple of 5 and not of 3.`
        : `${i} % 5 = ${i % 5}, not 0: a multiple of neither.`,
      { focus: "t5", eval: { expr: `${i} % 5 === 0`, val: m5 } },
    );
    if (m5) push(9, "Buzz", `Push <b>"Buzz"</b>.`);
    else
      push(
        11,
        i,
        `All three tests failed, so ${i} stays a <b>number</b>: pushed as the integer ${i}, not the string "${i}" (the grader compares with deepEqual).`,
      );
  }
  S(
    3,
    `<code class='inl'>i++</code> makes it <b>${n + 1}</b>; ${n + 1} &lt;= ${n} is <b>false</b>, so the loop ends.`,
    { focus: "loop", changed: ["i"] },
  );
  inLoop = false;
  S(14, `Return the list: <b>${n}</b> items, one per number from 1 to ${n}.`, {
    focus: "ret",
    done: true,
  });
  return steps;
}

export default {
  n: 107,
  id: "fizzbuzz",
  title: "FizzBuzz",
  dates: ["2025-11-25"],
  statement: `Given an integer (<code class="inl">n</code>), return an array of integers from <code class="inl">1</code> to <code class="inl">n</code> (inclusive), replacing numbers that are multiple of: 3 with <code class="inl">"Fizz"</code>, 5 with <code class="inl">"Buzz"</code>, and 3 and 5 with <code class="inl">"FizzBuzz"</code>. <span class="rule">Example: <code class="inl">fizzBuzz(4)</code> → <code class="inl">[1, 2, "Fizz", 4]</code>. Its inverse is #108 (BuzzFizz), which checks a finished sequence.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(n)",
      approach: `One pass from 1 to <code class='inl'>n</code>, pushing one item per number. The rules overlap, so test the most specific one first: <code class='inl'>i % 15 === 0</code> gives <b>"FizzBuzz"</b>, then 3, then 5, else the number itself (a number, not a string). The dashed cells are the multiples of 15, and the red line scores the tempting wrong order, <code class='inl'>i % 3</code> first, which prints "Fizz" there. It passes <b>n = 2, 4, 8</b> and fails <b>20</b> and <b>50</b>, so the grader's small cases hide the mistake. You can also build the word instead (<code class='inl'>s = ""</code>, append "Fizz" on 3, "Buzz" on 5, push <code class='inl'>s || i</code>): that is the same one pass with 15 spelled as two appends, so it has no tab of its own. #108 runs this backwards. The five chips <b>2, 4, 8, 20, 50</b> are the official cases; <b>1</b> and <b>15</b> are ours. Type any n up to ${MAX}.`,
      code: `// One pass; test the most specific rule first, because 15 is also a multiple of 3 and of 5.
function fizzBuzz(n: number): (number | string)[] {
  const result: (number | string)[] = [];
  for (let i = 1; i <= n; i++) {
    if (i % 15 === 0) result.push("FizzBuzz");
    else if (i % 3 === 0) result.push("Fizz");
    else if (i % 5 === 0) result.push("Buzz");
    else result.push(i);
  }
  return result;
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `One loop pass per number: the 15 test, then 3, then 5, then the number itself. The default is <b>20</b>: watch <b>15</b>, the first pass that stops at the very first test. Try <b>8</b> for the first Buzz, <b>15</b> to end on a FizzBuzz, and <b>50</b> for the full official run (235 steps; scrub through it). The first five presets are official, <b>1</b> and <b>15</b> are ours. The board takes any n up to ${MAX}; the trace stops at ${STEP_MAX}. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            label: "n =",
            value: CASES[3] ?? 20,
            min: 1,
            max: STEP_MAX,
            presets: CASES,
            hint: `1 to ${STEP_MAX}; first ${OFFICIAL} presets are official`,
          },
        }),
    },
  ],
} satisfies Challenge;
