// #85 · Word Counter — split on the single space and count the pieces that are not empty.
// The only separator is the space. Punctuation and hyphens are not boundaries, they stay glued to the word:
// "semi-colon" is one word and "dog." is one word, so the official hyphen sentence counts 7, not 8.
//   parts = sentence.split(" ")   -> cut at every space
//   count the parts that are not ""  -> an empty piece is the gap between two spaces, not a word
// The one trap hides outside the official set: "".split(" ") is [""], one empty piece, so the bare
// `split(" ").length` says an empty sentence has 1 word. The official tests never send one (case 6 is ours), and a
// double space ("Hello  world", case 7, ours) is the same trap in the middle: three pieces, two words. Filtering the
// empty pieces fixes both, and the bare version passes all 5 official tests anyway.
// ONE approach, deliberately. A character scan that counts "non-space after a space" is the same count taken
// one letter at a time: same answer, same O(n), nothing on screen to watch differ (CONTRIBUTING Tier 3 §1-§3).
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";
import { must } from "@viz/kit";

// The 5 official freeCodeCamp cases in the grader's order, then two of ours.
//   1 "Hello world"                            the plain case, one space, two words
//   2 "The quick brown fox ... lazy dog."      a trailing "." stays on the last word
//   3 "I like coding challenges!"              a one-letter word and a "!" that does not split
//   4 "Complete the challenge in JavaScript..." a capital and a final "." change nothing
//   5 "The missing semi-colon crashed ..."     a hyphen is not a separator: semi-colon is one word
//   6 ""                                       ours: no words, but split(" ") still returns one empty piece
//   7 "Hello  world"                           ours: a double space leaves an empty piece in the middle
const CASES: { s: string; want?: number }[] = [
  { s: "Hello world", want: 2 },
  { s: "The quick brown fox jumps over the lazy dog.", want: 9 },
  { s: "I like coding challenges!", want: 4 },
  { s: "Complete the challenge in JavaScript and Python.", want: 7 },
  { s: "The missing semi-colon crashed the entire internet.", want: 7 },
  { s: "" },
  { s: "Hello  world" },
];
const OFFICIAL = 5; // CASES[0..4] are freeCodeCamp's; the rest are ours.

const countWords = (s: string) => s.split(" ").filter((w) => w !== "").length;
// The tempting shortcut: count the pieces without asking whether they are empty.
const bare = (s: string) => s.split(" ").length;

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .wc-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .wc-row { display:flex; flex-wrap:wrap; gap:6px; }
    .wc-w { font:700 14px var(--mono); padding:5px 10px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); position:relative; }
    .wc-w.hit { border-color:var(--good); color:var(--good); }
    .wc-w.gap { border-style:dashed; border-color:var(--danger); color:var(--danger); font-weight:600; }
    .wc-w i { position:absolute; top:-7px; right:-5px; font:700 9.5px var(--mono); font-style:normal; color:var(--bg); background:var(--good); border-radius:8px; padding:0 4px; }
    .wc-w.gap i { background:var(--danger); }
    .wc-r { font:12px var(--mono); padding:5px 10px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); align-self:flex-start; }
    .wc-r.hot { border-color:var(--danger); color:var(--danger); }
    .wc-r b { color:var(--text); }
    .wc-r.hot b { color:var(--danger); }
  `,
    ),
  );
}

function mount(host: HTMLElement) {
  ensureStyle();
  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "text";
  inp.value = must(CASES[4]).s;
  inp.style.width = "460px";
  ctl.append(el("span", "ctl-label", "sentence ="), inp);
  const pre = el("div", "controls");
  CASES.forEach((cs, i) => {
    const b = el("button", "chip", `${i + 1}`);
    b.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    b.addEventListener("click", () => {
      inp.value = cs.s;
      render();
    });
    pre.append(b);
  });
  const out = el("div");
  host.append(ctl, pre, out);
  inp.addEventListener("input", render);
  render();

  function render() {
    const s = inp.value;
    const n = countWords(s);
    out.innerHTML = "";
    const idx = CASES.findIndex((cs) => cs.s === s);
    const want = idx >= 0 && idx < OFFICIAL ? must(CASES[idx]).want : undefined;
    const wrap = el("div", "wc-wrap");

    const line = el("div", "result-line");
    line.append(
      el(
        "span",
        `badge ${want === undefined || want === n ? "ok" : "no"}`,
        `countWords(${JSON.stringify(s)}) → ${n}`,
      ),
    );
    if (want !== undefined)
      line.append(el("span", "more", "matches freeCodeCamp's expected output"));
    wrap.append(line);

    const row = el("div", "wc-row");
    let seen = 0;
    s.split(" ").forEach((w) => {
      const isGap = w === "";
      const p = el("span", `wc-w ${isGap ? "gap" : "hit"}`);
      p.innerHTML = isGap ? `∅<i>skip</i>` : `${esc(w)}<i>${++seen}</i>`;
      row.append(p);
    });
    wrap.append(row);

    const b = bare(s);
    const hot = b !== n;
    wrap.append(
      el(
        "div",
        `wc-r${hot ? " hot" : ""}`,
        `bare <b>split(" ").length</b> = <b>${b}</b>${hot ? " ✗" : ""}`,
      ),
    );
    wrap.append(el("div", "note", noteFor(s, n)));
    out.append(wrap);
  }
}

// What did THIS input exercise?
function noteFor(s: string, n: number) {
  if (s === "")
    return 'An empty sentence has <b>0</b> words, yet <code class=\'inl\'>"".split(" ")</code> returns one empty piece. Filtering the empty pieces is what makes the count 0.';
  const gaps = s.split(" ").filter((w) => w === "").length;
  const bits = [
    `${s.split(" ").length - gaps} of the pieces are words, so the answer is <b>${n}</b>.`,
  ];
  if (gaps > 0)
    bits.push(
      `${gaps} empty piece${gaps === 1 ? "" : "s"} (dashed) come from adjacent spaces. That is outside the challenge's one-space promise, but the filter handles it anyway; the bare length would count ${gaps === 1 ? "it" : "them"} as words.`,
    );
  const glued = s.split(" ").filter((w) => /[^\p{L}\p{N}]/u.test(w));
  if (glued.length > 0)
    bits.push(
      `Punctuation is not a boundary: ${glued.map((w) => `<code class='inl'>${esc(w)}</code>`).join(", ")} ${glued.length === 1 ? "stays" : "stay"} in one piece because only the space splits.`,
    );
  return bits.join(" ");
}

// ── STEP — split on spaces, then count the pieces that are not empty ─────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">countWords</span>(<span class="tok" data-t="arg">sentence</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> <span class="tok" data-t="parts">parts</span> = sentence.<span class="fn">split</span>(<span class="st">" "</span>);`,
  },
  {
    ln: 3,
    html: `  <span class="k">let</span> <span class="tok" data-t="count">count</span> = <span class="tok" data-t="zero">0</span>;`,
  },
  {
    ln: 4,
    html: `  <span class="k">for</span> (<span class="k">const</span> <span class="tok" data-t="w">w</span> <span class="k">of</span> parts) {`,
  },
  {
    ln: 5,
    html: `    <span class="k">if</span> (<span class="tok" data-t="test">w !== <span class="st">""</span></span>) <span class="tok" data-t="inc">count++</span>;`,
  },
  { ln: 6, html: `  }` },
  {
    ln: 7,
    html: `  <span class="k">return</span> <span class="tok" data-t="ret">count</span>;`,
  },
  { ln: 8, html: `}` },
];

function trace(idx: number) {
  const cs = must(CASES[Math.max(1, Math.min(CASES.length, idx)) - 1]);
  const s = cs.s;
  const parts = s.split(" ");
  const total = countWords(s);
  const steps: DbgStep[] = [];
  const q = (x: string) => JSON.stringify(x);

  const S = (
    line: number,
    note: string,
    x: {
      focus?: string;
      changed?: string[];
      eval?: { expr: string; val: boolean };
      done?: boolean;
      i?: number; // index of the piece the loop is on
      count?: number; // words counted so far
    } = {},
  ) => {
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = { sentence: q(s) };
    if (line >= 2) vars["parts"] = `[${parts.length} pieces]`;
    if (line >= 3) vars["count"] = x.count ?? 0;
    if (line >= 4 && line <= 5 && x.i !== undefined) vars["w"] = q(must(parts[x.i]));
    const structs: { label: string; items: string[]; newest?: boolean }[] = [];
    if (line >= 2) structs.push({ label: "parts", items: parts.map(q) });
    if (line >= 3) {
      const upTo = (x.count ?? 0) === 0 ? [] : parts.filter((w) => w !== "").slice(0, x.count);
      structs.push({
        label: "counted",
        items: upTo.map(q),
        newest: line === 5 && x.changed?.includes("count") === true,
      });
    }
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? String(total) : undefined,
      frames: [
        {
          title: `countWords(${q(s)})`,
          vars,
          changed: x.changed ?? [],
          structs,
          ret: x.done ? { value: String(total) } : undefined,
        },
      ],
    });
  };

  S(
    1,
    s === ""
      ? `The sentence is empty. It has no words at all, so the right answer is <b>0</b>, but watch what the next line hands back.`
      : `A sentence of ${s.length} characters comes in. A word is any run of non-space characters, so the <b>space</b> is the only thing that separates them; letters, "." and "-" are all just part of a word.`,
    { focus: "arg" },
  );
  S(
    2,
    `Cut at every space. ${
      s === ""
        ? `There are no spaces, so there is nothing to cut at and the whole (empty) string comes back as <b>one</b> piece, <code class='inl'>""</code>. That is the trap: <code class='inl'>parts.length</code> would be 1.`
        : parts.some((w) => w === "")
          ? `Two spaces in a row have nothing between them, so they leave an empty piece <code class='inl'>""</code>: ${parts.length} pieces, but not all of them are words.`
          : `That gives ${parts.length} pieces and each one is already a word, because the challenge promises exactly one space between words.`
    }`,
    { focus: "parts", changed: ["parts"] },
  );
  S(
    3,
    `Start the tally at 0. It counts only the pieces that pass the test below, which is why it is a separate number and not <code class='inl'>parts.length</code>.`,
    { focus: "count", changed: ["count"] },
  );
  let count = 0;
  parts.forEach((w, i) => {
    S(4, `Take piece ${i + 1} of ${parts.length}: <b>${w === "" ? "∅ (empty)" : esc(w)}</b>.`, {
      focus: "w",
      changed: ["w"],
      i,
      count,
    });
    const isWord = w !== "";
    S(
      5,
      isWord
        ? `${esc(w)} is not empty, so it is a word: the tally goes to <b>${count + 1}</b>.${/[^\p{L}\p{N}]/u.test(w) ? " Its punctuation came along inside the piece because only the space cuts, and that costs nothing." : ""}`
        : `An empty piece is the gap between two spaces, not a word. Skip it and leave the tally at <b>${count}</b>.`,
      {
        focus: isWord ? "inc" : "test",
        changed: isWord ? ["count"] : [],
        i,
        count: count + (isWord ? 1 : 0),
        eval: { expr: `w !== ""`, val: isWord },
      },
    );
    if (isWord) count++;
  });
  S(
    7,
    `Every piece has been looked at, and the tally is the answer: <b>${total}</b>.${
      total !== parts.length
        ? ` The bare <code class='inl'>parts.length</code> would have said ${parts.length}, which is why the empty pieces are filtered rather than counted.`
        : ""
    }`,
    { focus: "ret", count: total, done: true },
  );
  return steps;
}

export default {
  n: 85,
  id: "word-counter",
  title: "Word Counter",
  dates: ["2025-11-03"],
  statement: `Given a sentence string, return the number of words in the sentence. Words are any sequence of non-space characters and are separated by a single space. <span class="rule">Example: <code class="inl">countWords("Hello world")</code> → <code class="inl">2</code>. Punctuation does not split a word: <code class="inl">countWords("The missing semi-colon crashed the entire internet.")</code> → <code class="inl">7</code>, with <code class="inl">semi-colon</code> as one word.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(n)",
      approach: `Cut the sentence at every space and count the pieces that are not empty. Only the space separates words, so a hyphen or a trailing "." stays inside its word (case 5 has a hyphen and still counts 7). The filter is there for what the official set never sends: <code class='inl'>"".split(" ")</code> is <code class='inl'>[""]</code>, so the bare <code class='inl'>split(" ").length</code> reports 1 word in an empty sentence (case <b>6</b>, ours) and 3 in <code class='inl'>"Hello  world"</code> (case <b>7</b>, ours, a double space the challenge promises not to give you). The red line under the pieces scores that shortcut on the same input; it passes all five official cases. Type your own sentence or pick a case; 1 to 5 are freeCodeCamp's.`,
      code: `// Split at every space, then count the pieces that are not empty.
function countWords(sentence: string): number {
  return sentence.split(" ").filter((w) => w !== "").length;
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `Split once, then a loop asks of each piece whether it is a word, and a tally keeps the count (two steps per piece). Start on <b>case 5</b> and watch <code class='inl'>semi-colon</code> pass the test as a single piece. <b>Case 6</b> is ours: one empty piece, filtered out, so the return is 0 where <code class='inl'>parts.length</code> says 1. <b>Case 7</b> is ours too: the double space leaves a dashed-out empty piece in the middle. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            label: "case =",
            value: 5,
            min: 1,
            max: CASES.length,
            presets: CASES.map((_, i) => i + 1),
            hint: `1-${CASES.length}: 1-${OFFICIAL} official, ${CASES.length - OFFICIAL} ours`,
          },
        }),
    },
  ],
} satisfies Challenge;
