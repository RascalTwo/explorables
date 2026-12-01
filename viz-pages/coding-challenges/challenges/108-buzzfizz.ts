// #108 · BuzzFizz — #107 backwards: check each position, and stop at the first miss.
// #107 builds the FizzBuzz list from n; here the list arrives finished and the question is whether #107 could have made it.
// So the sequence is checked position by position against the rule, and one wrong position is enough to answer false:
// stop there, nothing after it can repair it. Three things in the statement are easy to read past:
//   "from 1 to the last item" - the last item is often a WORD ("Buzz"), so n cannot be read off it. The sequence has no
//        missing or extra elements, so n is its LENGTH, and position i (counting from 1) must hold fizzBuzz(i).
//   "must start at 1" - nothing special to code: a list that starts at 2 is wrong at position 1, because 1 is expected.
//   "remain as integers" - compare with !==, so the string "4" is not the number 4.
// The official set is 7 cases: 2 true and 5 false. Two false lists leave a number where a word belongs (positions 3 and 6),
// and three put a word where the number 14 belongs (FizzBuzz, Fizz, Buzz): 14 is a multiple of neither 3 nor 5.
// ONE approach, deliberately. Building fizzBuzz(sequence.length) with #107 and comparing the two lists is the same
// position-by-position check with a second array allocated first: same answer, and nothing on screen to watch differ
// (CONTRIBUTING Tier 3 §2). The demo shows the one cost that does vary: how many positions were read before the answer.
import { must } from "@viz/kit";
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

type Cell = number | string;

// The 7 official freeCodeCamp cases in the grader's order, then three of ours.
//   1  [1, 2, "Fizz", 4]                       true    a correct 4
//   2  [1, 2, 3, 4]                            false   position 3 holds the number 3, not "Fizz"
//   3  [1, 2, "Fizz", 4, "Buzz", 7]           false   position 6 holds 7, not "Fizz"
//   4  14 items ending 13, "FizzBuzz"          false   position 14 holds a word, but 14 is not a multiple of 3 or 5
//   5  14 items ending 13, "Fizz"              false   position 14 holds "Fizz", not 14
//   6  14 items ending 13, "Buzz"              false   position 14 holds "Buzz", not 14
//   7  the 50-item correct list                true    the whole 1..50 run, FizzBuzz at 15, 30 and 45
//   8  [1, 2, "Fizz", 4, "Buzz"]               true    ours: the last item is a word, so n is the length, not the last item
//   9  [2, "Fizz", 4]                          false   ours: does not start at 1, so the first position already misses
//  10  [1, 2, "Fizz", "4"]                     false   ours: the right text in the wrong type; "4" is not the integer 4
const FIRST14 = [1, 2, "Fizz", 4, "Buzz", "Fizz", 7, 8, "Fizz", "Buzz", 11, "Fizz", 13];
const FULL50: Cell[] = [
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
const CASES: Cell[][] = [
  [1, 2, "Fizz", 4],
  [1, 2, 3, 4],
  [1, 2, "Fizz", 4, "Buzz", 7],
  [...FIRST14, "FizzBuzz"],
  [...FIRST14, "Fizz"],
  [...FIRST14, "Buzz"],
  FULL50,
  [1, 2, "Fizz", 4, "Buzz"],
  [2, "Fizz", 4],
  [1, 2, "Fizz", "4"],
];
const OFFICIAL = 7; // CASES[0..6] are freeCodeCamp's; the rest are ours.
const WANT = [true, false, false, false, false, false, true]; // the grader's answers, same order
const MAX = 100;

const show = (v: unknown) => JSON.stringify(v);
const expectedAt = (i: number): Cell =>
  i % 15 === 0 ? "FizzBuzz" : i % 3 === 0 ? "Fizz" : i % 5 === 0 ? "Buzz" : i;
// The first position (1-based) whose item is wrong, or 0 when the whole sequence is correct. Same loop as the solution.
const firstMiss = (seq: Cell[]) => {
  for (let i = 1; i <= seq.length; i++) if (seq[i - 1] !== expectedAt(i)) return i;
  return 0;
};

const label = (seq: Cell[]) =>
  seq.length <= 6
    ? show(seq).replaceAll(",", ", ")
    : `${seq.length} items, ends ${show(seq.at(-1))}`;

const isCell = (x: unknown): x is Cell =>
  typeof x === "string" || (typeof x === "number" && Number.isFinite(x));

// A JSON array of 1..MAX numbers and strings.
function parseSeq(s: string): Cell[] | null {
  let v: unknown;
  try {
    v = JSON.parse(s);
  } catch {
    return null;
  }
  if (!Array.isArray(v) || v.length === 0 || v.length > MAX) return null;
  const items: unknown[] = v;
  return items.every(isCell) ? items : null;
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
    .bzf-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .bzf-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(78px, 1fr)); gap:5px; }
    .bzf-c { border:1px solid var(--good); background:var(--panel-2); border-radius:8px; padding:4px 4px 6px; text-align:center; font:700 12px var(--mono); color:var(--text); }
    .bzf-c small { display:block; font:10px var(--mono); color:var(--muted); }
    .bzf-c em { display:block; font:10px var(--mono); font-style:normal; color:var(--muted); min-height:13px; }
    .bzf-c.bad { border-color:var(--danger); color:var(--danger); border-width:2px; }
    .bzf-c.bad em { color:var(--danger); }
    .bzf-c.skip { border:1px dashed var(--border); color:var(--muted); opacity:.55; }
    .bzf-r { font:12px var(--mono); padding:5px 10px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); align-self:flex-start; }
    .bzf-r b { color:var(--text); }
  `,
    ),
  );
}

// What did THIS input exercise?
function noteFor(seq: Cell[], miss: number) {
  const last = seq.at(-1);
  if (miss === 0)
    return typeof last === "string"
      ? `Correct. The last item is the word <b>${esc(last)}</b>, so the sequence's end cannot be read as a number: <code class='inl'>n</code> is the <b>length</b> (${seq.length}), and every position 1..${seq.length} matched the rule.`
      : `Correct: all <b>${seq.length}</b> positions hold what #107's rule says they should, so the loop ran to the end and returned true. A true answer is the only one that has to read every item.`;
  const got = must(seq[miss - 1]);
  const want = expectedAt(miss);
  if (miss === 1)
    return `Position 1 must hold the integer <b>1</b>, and it holds ${esc(show(got))}. A list that does not start at 1 fails at once: there is nothing to check after it.`;
  if (
    typeof got === "string" &&
    typeof want === "number" &&
    got.trim() !== "" &&
    Number(got) === want
  )
    return `Position ${miss} holds the string <b>${esc(show(got))}</b>, the right digits in the wrong type. The statement says "integers", so <code class='inl'>!==</code> (not a loose compare) is what rejects it.`;
  if (typeof got === "number" && typeof want === "number")
    return `Position ${miss} must be the number <b>${miss}</b>, a multiple of neither 3 nor 5, and the list has the number ${got}: the right kind of cell with the wrong value.`;
  if (typeof got === "number")
    return `Position ${miss} is a multiple of ${miss % 15 === 0 ? "3 and 5" : miss % 3 === 0 ? "3" : "5"}, so it must be <b>${esc(show(want))}</b>; the list left the number ${got} there.`;
  if (typeof want === "number")
    return `Position ${miss} is ${miss}, a multiple of neither 3 nor 5, so it must stay the number <b>${miss}</b>; the list put the word ${esc(show(got))} there.`;
  return `Position ${miss} must be <b>${esc(show(want))}</b>, but the list says ${esc(show(got))}: the right kind of cell with the wrong word.`;
}

// ── DEMO — the sequence, read position by position ───────────────────────────
function mount(host: HTMLElement) {
  ensureStyle();
  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "text";
  inp.value = show(CASES[2]).replaceAll(",", ", ");
  inp.style.width = "min(100%, 420px)";
  ctl.append(
    el("span", "ctl-label", "sequence ="),
    inp,
    el("span", "muted", `a JSON array of 1 to ${MAX} numbers and strings`),
  );
  const pre = el("div", "controls");
  CASES.forEach((seq, i) => {
    const c = el("button", "chip", esc(label(seq)));
    c.title = i < OFFICIAL ? `official freeCodeCamp case (${WANT[i]})` : "ours";
    c.addEventListener("click", () => {
      inp.value = show(seq).replaceAll(",", ", ");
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
    const seq = parseSeq(inp.value);
    if (seq === null) {
      const line = el("div", "result-line");
      line.append(el("span", "badge no", "not a sequence"));
      line.append(
        el(
          "span",
          "more",
          `needs a JSON array of 1 to ${MAX} numbers and strings, like [1, 2, "Fizz", 4]`,
        ),
      );
      out.append(line);
      return;
    }
    const miss = firstMiss(seq);
    const ans = miss === 0;
    const idx = CASES.findIndex((c) => show(c) === show(seq));
    const wrap = el("div", "bzf-wrap");

    const line = el("div", "result-line");
    line.append(
      el(
        "span",
        `badge ${idx < 0 || idx >= OFFICIAL || WANT[idx] === ans ? "ok" : "no"}`,
        `isFizzBuzz(${seq.length} items) → ${ans}`,
      ),
    );
    if (idx >= 0 && idx < OFFICIAL)
      line.append(el("span", "more", "matches freeCodeCamp's expected output"));
    wrap.append(line);

    const read = ans ? seq.length : miss;
    const grid = el("div", "bzf-grid");
    seq.forEach((v, k) => {
      const i = k + 1;
      if (miss && i > miss)
        grid.append(el("div", "bzf-c skip", `<small>${i}</small>${esc(show(v))}<em>not read</em>`));
      else if (i === miss)
        grid.append(
          el(
            "div",
            "bzf-c bad",
            `<small>${i}</small>${esc(show(v))}<em>want ${esc(show(expectedAt(i)))}</em>`,
          ),
        );
      else grid.append(el("div", "bzf-c", `<small>${i}</small>${esc(show(v))}<em>&nbsp;</em>`));
    });
    wrap.append(grid);

    wrap.append(
      el(
        "div",
        "bzf-r",
        ans
          ? `positions read: <b>${read}</b> of ${seq.length} (a true answer has to read them all)`
          : `positions read: <b>${read}</b> of ${seq.length}, then <code class='inl'>return false</code>${miss < seq.length ? `: the other ${seq.length - miss} are never looked at` : ""}`,
      ),
    );
    wrap.append(el("div", "note", noteFor(seq, miss)));
    out.append(wrap);
  }
}

// ── STEP — one position per pass, stop at the first miss ─────────────────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">isFizzBuzz</span>(<span class="tok" data-t="arg">sequence</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">for</span> (<span class="k">let</span> <span class="tok" data-t="loop">i = 1; i &lt;= sequence.length; i++</span>) {`,
  },
  {
    ln: 3,
    html: `    <span class="k">const</span> <span class="tok" data-t="exp">expected = i % 15 === 0 ? <span class="st">"FizzBuzz"</span> : i % 3 === 0 ? <span class="st">"Fizz"</span> : i % 5 === 0 ? <span class="st">"Buzz"</span> : i</span>;`,
  },
  {
    ln: 4,
    html: `    <span class="k">if</span> (<span class="tok" data-t="cmp">sequence[i - 1] !== expected</span>) {`,
  },
  {
    ln: 5,
    html: `      <span class="k">return</span> <span class="tok" data-t="no"><span class="k">false</span></span>;`,
  },
  { ln: 6, html: `    }` },
  { ln: 7, html: `  }` },
  {
    ln: 8,
    html: `  <span class="k">return</span> <span class="tok" data-t="yes"><span class="k">true</span></span>;`,
  },
  { ln: 9, html: `}` },
];

function trace(input: number): DbgStep[] {
  const c = Math.min(Math.max(Math.floor(input), 1), CASES.length);
  const seq = must(CASES[c - 1]);
  const steps: DbgStep[] = [];
  let i = 0;
  let inLoop = false; // `let i` belongs to the for
  let expected: Cell | undefined; // `const expected` lives for one pass only

  const S = (
    line: number,
    note: string,
    x: {
      focus?: string;
      changed?: string[];
      eval?: { expr: string; val: boolean };
      done?: boolean;
      value?: boolean;
    } = {},
  ) => {
    // A name appears only once the line that declares it has run, and block-scoped ones leave with their block.
    const vars: Record<string, unknown> = { sequence: `[${seq.length} items]` };
    if (inLoop) vars["i"] = i;
    if (inLoop && expected !== undefined) vars["expected"] = show(expected);
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? x.value : undefined,
      frames: [
        {
          title: `isFizzBuzz(${label(seq)})`,
          vars,
          changed: x.changed ?? [],
          structs: [{ label: "sequence", items: [...seq] }],
          ret: x.done ? { value: x.value } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `Is this list exactly what #107's <code class='inl'>fizzBuzz(${seq.length})</code> would return? Check it one position at a time. The last item (${esc(show(seq.at(-1)))}) is not read as n: the list has no missing or extra items, so n is its length, <b>${seq.length}</b>.`,
    { focus: "arg" },
  );
  for (i = 1; i <= seq.length; i++) {
    inLoop = true;
    expected = undefined;
    S(
      2,
      i === 1
        ? `<b>i = 1</b>: the list must start at 1, so positions count from 1 (the item at index <code class='inl'>i - 1</code>).`
        : `<code class='inl'>i++</code> makes it <b>${i}</b>; ${i} &lt;= ${seq.length}, so position ${i} still has to be checked.`,
      { focus: "loop", changed: ["i"] },
    );
    expected = expectedAt(i);
    const want =
      typeof expected === "string"
        ? `a multiple of ${expected === "FizzBuzz" ? "both 3 and 5" : expected === "Fizz" ? "3" : "5"}, so the word <b>${expected}</b>`
        : `a multiple of neither 3 nor 5, so it stays the number <b>${i}</b>`;
    S(3, `Position ${i} is ${want}. Same ladder as #107: 15 first, then 3, then 5.`, {
      focus: "exp",
      changed: ["expected"],
    });
    const bad = seq[i - 1] !== expected;
    S(
      4,
      bad
        ? `<b>${esc(show(seq[i - 1]))} !== ${esc(show(expected))}</b>: this position is wrong. Strict <code class='inl'>!==</code>, so a string "4" never passes for the number 4.`
        : `<b>${esc(show(seq[i - 1]))} === ${esc(show(expected))}</b>: position ${i} is right, move on.`,
      { focus: "cmp", eval: { expr: `${show(seq[i - 1])} !== ${show(expected)}`, val: bad } },
    );
    if (bad) {
      S(
        5,
        `Return <b>false</b> right here. One wrong position is enough, and the ${seq.length - i} item${seq.length - i === 1 ? "" : "s"} after it cannot change that, so they are never read.`,
        { focus: "no", done: true, value: false },
      );
      return steps;
    }
  }
  inLoop = false;
  expected = undefined;
  S(
    8,
    `The loop ran out of positions without a miss: all <b>${seq.length}</b> items matched, with nothing missing or extra, so the answer is <b>true</b>.`,
    { focus: "yes", done: true, value: true },
  );
  return steps;
}

export default {
  n: 108,
  id: "buzzfizz",
  title: "BuzzFizz",
  dates: ["2025-11-26"],
  statement: `Given an array, determine if it is a correct FizzBuzz sequence from 1 to the last item in the array. A sequence is correct if numbers that are multiples of 3 are replaced with <code class="inl">"Fizz"</code>, multiples of 5 with <code class="inl">"Buzz"</code>, multiples of both with <code class="inl">"FizzBuzz"</code>, and all other numbers remain as integers in ascending order, starting from 1. The array must start at 1 and have no missing or extra elements. <span class="rule">Example: <code class="inl">isFizzBuzz([1, 2, "Fizz", 4])</code> → <code class="inl">true</code>; <code class="inl">isFizzBuzz([1, 2, 3, 4])</code> → <code class="inl">false</code>. This is #107 (FizzBuzz) run backwards.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(n)",
      approach: `#107 turns n into the list; this turns a list back into a yes or no. Position <code class='inl'>i</code> (from 1) must hold what #107's rule gives for <code class='inl'>i</code>: the word for a multiple of 15, 3 or 5, else the number <code class='inl'>i</code> itself. Compare each item with <code class='inl'>!==</code> and <b>return false at the first miss</b>; reaching the end means <b>true</b>. Two details: n is the list's <b>length</b>, since the last item is often a word and cannot be read as a number, and the compare is strict, so the string <code class='inl'>"4"</code> is not the integer 4. The counter shows how many positions were read: a wrong item early costs almost nothing, a correct list reads them all. The seven official chips are cases <b>1 to 7</b> (2 true, 5 false); the last three are ours: a list ending on a word, a list not starting at 1, and a string where a number belongs. Edit the sequence freely (JSON, up to ${MAX} items).`,
      code: `// Position i (from 1) must hold what #107 gives for i. n is the length: the last item may be a word.
function isFizzBuzz(sequence: (number | string)[]): boolean {
  for (let i = 1; i <= sequence.length; i++) {
    const expected = i % 15 === 0 ? "FizzBuzz" : i % 3 === 0 ? "Fizz" : i % 5 === 0 ? "Buzz" : i;
    if (sequence[i - 1] !== expected) return false; // one wrong position is enough
  }
  return true;
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `One pass per position: build what should be there, compare, and stop at the first difference. The default is case <b>3</b>, <code class='inl'>[1, 2, "Fizz", 4, "Buzz", 7]</code>: five positions pass and the sixth wants <b>"Fizz"</b>. Case <b>2</b> fails at 3 (the number where the word belongs), <b>4</b> to <b>6</b> all fail at position 14, each holding a different word where the number 14 belongs, and <b>7</b> runs the full 50 (about 150 steps) to a <b>true</b>. Cases 1 to 7 are official; <b>8</b> (a list ending on a word), <b>9</b> (starts at 2) and <b>10</b> (the string "4") are ours. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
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
            hint: `1 to ${CASES.length}; cases 1 to ${OFFICIAL} are official, the rest are ours`,
          },
        }),
    },
  ],
} satisfies Challenge;
