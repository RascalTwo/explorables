// #112 · AI Detector — three independent counters, any one over its limit says "AI".
// Dashes, matched sets of parentheses and long words are three separate tallies of the same string, and the verdict
// is an OR of three thresholds (2, 2, 3). The one real decision is what a "word" is: split on single spaces, then
// strip every non-letter BEFORE measuring, so "(excited)" is 7 letters and "Clever," is 6, not 8 and 7.
// "Sets" of parentheses means matched pairs: a ")" with nothing open, or a "(" never closed, is not a set.
// That reading is ours (the statement does not say, and no official case separates it from counting every "(").
// ONE approach, deliberately. Three regex matches (/-/g, /\(.*?\)/g, a length filter) are the same three counters
// spelled differently, and fold nested or stray parentheses less clearly (CONTRIBUTING Tier 3 §1-§2).
// The five official cases cover each rule alone: 1 trips none, 2 sits one short on all three, 3 is two dashes,
// 4 is long words, 5 is two sets. 6 to 8 are ours:
// punctuation that makes a 6-letter word look 7 long, hyphens in compound words, and stray parentheses.
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

// The 5 official freeCodeCamp cases in the grader's order, then three of ours.
//   1 "The quick brown fox jumped over the lazy dog."        Human  no dash, no parentheses, no long word
//   2 "The hypersonic brown fox - jumped (over) the lazy dog."  Human  one dash, one set, one long word: all one short
//   3 "Yes - you're right! I made a mistake there - let me try again."  AI  two dashes
//   4 "The extraordinary students were studying vivaciously."   AI  four 7+ letter words
//   5 "The (excited) student was (coding) in the library."      AI  two sets of parentheses
//   6 "Clever, modest, honest, simple, gentle."                 Human  ours: five 6-letter words, 7 characters with a comma
//   7 "A well-known, long-lasting idea."                        AI     ours: a hyphen is a dash, even inside a word
//   8 "A ) stray ( and (one) set."                              Human  ours: only "(one)" is a matched set
const OFFICIAL = [
  "The quick brown fox jumped over the lazy dog.",
  "The hypersonic brown fox - jumped (over) the lazy dog.",
  "Yes - you're right! I made a mistake there - let me try again.",
  "The extraordinary students were studying vivaciously.",
  "The (excited) student was (coding) in the library.",
];
const CASES = [
  ...OFFICIAL,
  "Clever, modest, honest, simple, gentle.",
  "A well-known, long-lasting idea.",
  "A ) stray ( and (one) set.",
];
const EXPECTED = ["Human", "Human", "AI", "AI", "AI"];
const WANT = new Map(OFFICIAL.map((t, i) => [t, EXPECTED[i] ?? ""]));

const letters = (w: string) => w.replaceAll(/[^a-z]/giu, "");
const q = (s: string) => JSON.stringify(s);

// The solution, instrumented only enough to draw it: the three tallies and the per-word letter counts.
function analyse(text: string) {
  let dashes = 0,
    open = 0,
    sets = 0;
  for (const ch of text) {
    if (ch === "-") dashes++;
    else if (ch === "(") open++;
    else if (ch === ")" && open > 0) {
      open--;
      sets++;
    }
  }
  const words = text.split(" ").map((raw) => ({ raw, n: letters(raw).length }));
  const long = words.filter((w) => w.n >= 7).length;
  return {
    dashes,
    sets,
    long,
    words,
    verdict: dashes >= 2 || sets >= 2 || long >= 3 ? "AI" : "Human",
  };
}

const RULES = [
  { key: "dashes", label: "dashes  -", limit: 2 },
  { key: "sets", label: "sets of ( )", limit: 2 },
  { key: "long", label: "words of 7+ letters", limit: 3 },
] as const;

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .aid-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .aid-rules { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:8px; }
    .aid-r { padding:8px 10px; border:1px solid var(--border); border-radius:9px; background:var(--panel-2); display:flex; flex-direction:column; gap:6px; }
    .aid-r.fire { border-color:var(--danger); background:color-mix(in srgb, var(--danger) 10%, transparent); }
    .aid-rt { font:700 10px var(--mono); letter-spacing:.06em; text-transform:uppercase; color:var(--muted); }
    .aid-rn { font:700 20px var(--mono); color:var(--text); }
    .aid-rn small { font:12px var(--mono); color:var(--muted); }
    .aid-r.fire .aid-rn { color:var(--danger); }
    .aid-pips { display:flex; gap:4px; }
    .aid-pips i { width:100%; height:6px; border-radius:3px; background:var(--panel); }
    .aid-pips i.on { background:var(--accent); }
    .aid-r.fire .aid-pips i.on { background:var(--danger); }
    .aid-toks { display:flex; flex-wrap:wrap; gap:5px; }
    .aid-tok { display:flex; flex-direction:column; align-items:center; gap:1px; padding:4px 8px; border:1px solid var(--border); border-radius:8px; background:var(--panel-2); }
    .aid-tok b { font:700 13px var(--mono); color:var(--text); white-space:pre; }
    .aid-tok i { font:700 10px var(--mono); font-style:normal; color:var(--muted); }
    .aid-tok.long { border-color:var(--accent); }
    .aid-tok.long i { color:var(--accent); }
    .aid-x { color:var(--muted); text-decoration:line-through; opacity:.75; }
    .aid-d { color:var(--warn); }
    .aid-p { color:var(--c3, var(--accent)); }
    .aid-cmp { font:12px var(--sans); color:var(--muted); padding:5px 10px; border:1px dashed var(--border); border-radius:8px; }
    .aid-cmp b { font-family:var(--mono); color:var(--text); }
    .aid-chip { white-space:pre; }
    @media (max-width:640px) { .aid-rules { grid-template-columns:1fr; } }
  `,
    ),
  );
}

// One token: dashes amber, parentheses highlighted, every other non-letter struck through (it is not measured).
const tokenHtml = (raw: string) =>
  raw
    ? Array.from(raw)
        .map((c) =>
          /[a-z]/iu.test(c)
            ? esc(c)
            : c === "-"
              ? `<span class="aid-d">-</span>`
              : c === "(" || c === ")"
                ? `<span class="aid-p">${c}</span>`
                : `<span class="aid-x">${esc(c)}</span>`,
        )
        .join("")
    : "∅";

function mount(host: HTMLElement) {
  ensureStyle();

  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "text";
  inp.value = OFFICIAL[1] ?? "";
  inp.style.width = "460px";
  ctl.append(el("span", "ctl-label", "text ="), inp);

  // Chips come off CASES, so a case added there can never go unreachable here.
  const pre = el("div", "controls");
  CASES.forEach((t, i) => {
    const c = el("button", "chip aid-chip", `${i + 1}`);
    c.title = `${i < OFFICIAL.length ? "official freeCodeCamp case" : "ours"}: ${t}`;
    c.addEventListener("click", () => {
      inp.value = t;
      render();
    });
    pre.append(c);
  });

  const out = el("div");
  host.append(ctl, pre, out);
  inp.addEventListener("input", render);
  render();

  function render() {
    const text = inp.value;
    const a = analyse(text);
    const want = WANT.get(text);
    const ok = want === undefined || want === a.verdict;
    out.innerHTML = "";
    const wrap = el("div", "aid-wrap");

    const line = el("div", "result-line");
    line.append(
      el("span", `badge ${ok ? "ok" : "no"}`, `detectAI(${esc(q(text))}) → ${esc(q(a.verdict))}`),
    );
    if (want !== undefined)
      line.append(el("span", "aid-cmp", `matches freeCodeCamp's expected <b>${esc(q(want))}</b>`));
    wrap.append(line);

    const rules = el("div", "aid-rules");
    for (const r of RULES) {
      const n = a[r.key];
      const fire = n >= r.limit;
      const pips = Array.from(
        { length: r.limit },
        (_, i) => `<i class="${i < n ? "on" : ""}"></i>`,
      ).join("");
      rules.append(
        el(
          "div",
          "aid-r" + (fire ? " fire" : ""),
          `<span class="aid-rt">${r.label}</span><span class="aid-rn">${n} <small>/ ${r.limit}${fire ? " · trips" : ""}</small></span><span class="aid-pips">${pips}</span>`,
        ),
      );
    }
    wrap.append(rules);

    const toks = el("div", "aid-toks");
    a.words.forEach((w) => {
      toks.append(
        el(
          "div",
          "aid-tok" + (w.n >= 7 ? " long" : ""),
          `<b>${tokenHtml(w.raw)}</b><i>${w.n} letter${w.n === 1 ? "" : "s"}</i>`,
        ),
      );
    });
    wrap.append(toks);
    wrap.append(
      el(
        "div",
        "muted",
        `Each token is split on a single space; struck-through characters are not letters, so they are not measured. Amber is a dash, a tinted bracket is a parenthesis. A word counts when its <b>letters</b> reach 7.`,
      ),
    );
    wrap.append(el("div", "note", noteFor(text, a)));
    out.append(wrap);
  }
}

// What did THIS input exercise? Every branch names a different rule.
function noteFor(text: string, a: ReturnType<typeof analyse>) {
  const tripped = RULES.filter((r) => a[r.key] >= r.limit);
  if (tripped.length === 0) {
    const rawLong = text.split(" ").filter((w) => w.length >= 7 && letters(w).length < 7).length;
    if (rawLong > 0)
      return `<b>${rawLong}</b> token${rawLong === 1 ? " is" : "s are"} 7 or more characters long but under 7 <i>letters</i>: the comma, period or bracket pads it. Measuring the raw token would call this AI; stripping the non-letters first, as the statement says, keeps it <b>Human</b>.`;
    if (a.dashes === 1 && a.sets === 1)
      return `Every counter is one short of its limit: <b>1</b> dash, <b>1</b> set of parentheses and ${a.long} long word${a.long === 1 ? "" : "s"}. The rules fire on <b>2</b>, <b>2</b> and <b>3</b>; one of each is not enough, which is why this stays Human.`;
    if (/[()]/u.test(text) && a.sets < 2)
      return `The parentheses here are not two matched pairs: a <code class='inl'>)</code> with nothing open is skipped and an unclosed <code class='inl'>(</code> never becomes a set, so only <b>${a.sets}</b> set${a.sets === 1 ? "" : "s"} counts. Counting every <code class='inl'>(</code> would say AI, but a "set" is a pair.`;
    return `None of the three counters reaches its limit (<b>${a.dashes}</b> dash${a.dashes === 1 ? "" : "es"}, <b>${a.sets}</b> set${a.sets === 1 ? "" : "s"}, <b>${a.long}</b> long word${a.long === 1 ? "" : "s"}), so the answer is <b>Human</b>. Try adding a second dash.`;
  }
  const names = tripped.map((r) => r.label.split("  ")[0]).join(" and ");
  if (tripped.length > 1)
    return `More than one rule trips (<b>${names}</b>); the verdict is an OR, so any one of them is enough and the others change nothing. Both loops still run to the end: the code does not stop at the first hit.`;
  if (tripped[0]?.key === "dashes")
    return a.words.some((w) => /\w-\w/u.test(w.raw))
      ? `A hyphen is a dash. The statement says "dashes (<code class='inl'>-</code>)", and the string has no other kind, so a hyphen inside a compound word counts like a spaced one: <b>${a.dashes}</b> dashes is enough.`
      : `<b>${a.dashes}</b> dashes reach the limit of 2, so the answer is <b>AI</b> whatever else the string holds. Dashes are counted anywhere in the text, spaced or not.`;
  if (tripped[0]?.key === "sets")
    return `<b>${a.sets}</b> matched sets of parentheses reach the limit of 2. A set is an opening bracket and the closing one that matches it; the text inside does not matter, and nested pairs count separately.`;
  return `<b>${a.long}</b> words have 7 or more <i>letters</i> (after the punctuation is stripped), reaching the limit of 3, so the answer is <b>AI</b>. A short word does not count however much punctuation surrounds it.`;
}

// ── STEP — scan the characters, then measure the words ─────────────────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">detectAI</span>(<span class="tok" data-t="arg">text</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">let</span> <span class="tok" data-t="init">dashes = 0, open = 0, sets = 0, long = 0</span>;`,
  },
  {
    ln: 3,
    html: `  <span class="k">for</span> (<span class="k">const</span> <span class="tok" data-t="ch">ch</span> <span class="k">of</span> text) {`,
  },
  {
    ln: 4,
    html: `    <span class="k">if</span> (<span class="tok" data-t="dash">ch === <span class="st">"-"</span></span>) dashes++;`,
  },
  {
    ln: 5,
    html: `    <span class="k">else if</span> (<span class="tok" data-t="open">ch === <span class="st">"("</span></span>) open++;`,
  },
  {
    ln: 6,
    html: `    <span class="k">else if</span> (<span class="tok" data-t="close">ch === <span class="st">")"</span> &amp;&amp; open &gt; 0</span>) { open--; sets++; }`,
  },
  { ln: 7, html: `  }` },
  {
    ln: 8,
    html: `  <span class="k">for</span> (<span class="k">const</span> <span class="tok" data-t="raw">raw</span> <span class="k">of</span> text.<span class="fn">split</span>(<span class="st">" "</span>)) {`,
  },
  {
    ln: 9,
    html: `    <span class="k">const</span> <span class="tok" data-t="word">word = raw.<span class="fn">replace</span>(<span class="st">/[^a-z]/gi</span>, <span class="st">""</span>)</span>;`,
  },
  {
    ln: 10,
    html: `    <span class="k">if</span> (<span class="tok" data-t="len">word.length &gt;= 7</span>) <span class="tok" data-t="inc">long++</span>;`,
  },
  { ln: 11, html: `  }` },
  {
    ln: 12,
    html: `  <span class="k">return</span> <span class="tok" data-t="ret">dashes &gt;= 2 || sets &gt;= 2 || long &gt;= 3 ? <span class="st">"AI"</span> : <span class="st">"Human"</span></span>;`,
  },
  { ln: 13, html: `}` },
];

// The running state of the instrumented solution, shared by the step recorders below.
type St = {
  dashes: number;
  open: number;
  sets: number;
  long: number;
  ch: string | null;
  tok: { raw: string; word: string | null } | null;
};
type Extra = {
  focus?: string | undefined;
  changed?: string[] | undefined;
  eval?: { expr: string; val: boolean } | undefined;
  done?: boolean | undefined;
  result?: string | undefined;
  ret?: { value: string } | undefined;
};
type Rec = (line: number, note: string, x?: Extra) => void;

// One character that matters: a dash, an opening bracket, or a closing one (a set only if one is open).
function charStep(S: Rec, st: St, c: string) {
  st.ch = c;
  if (c === "-") {
    st.dashes++;
    S(
      4,
      `A dash: <code class='inl'>dashes</code> becomes <b>${st.dashes}</b>. It counts wherever it is, between words or inside one, so a hyphen in "well-known" counts as well.`,
      { focus: "dash", changed: ["ch", "dashes"], eval: { expr: `${q(c)} === "-"`, val: true } },
    );
  } else if (c === "(") {
    st.open++;
    S(
      5,
      `An opening bracket: <code class='inl'>open</code> becomes <b>${st.open}</b>. It is not a <i>set</i> yet; it only becomes one when a <code class='inl'>)</code> closes it.`,
      { focus: "open", changed: ["ch", "open"], eval: { expr: `${q(c)} === "("`, val: true } },
    );
  } else if (st.open > 0) {
    st.open--;
    st.sets++;
    S(
      6,
      `A closing bracket with <b>${st.open + 1}</b> open: it closes one, so <code class='inl'>open</code> drops to <b>${st.open}</b> and <code class='inl'>sets</code> rises to <b>${st.sets}</b>. Nested pairs close one at a time and each counts.`,
      {
        focus: "close",
        changed: ["ch", "open", "sets"],
        eval: { expr: `")" && ${st.open + 1} > 0`, val: true },
      },
    );
  } else {
    S(
      6,
      `A closing bracket with <b>nothing open</b>: <code class='inl'>open &gt; 0</code> is false, so it is skipped. A stray <code class='inl'>)</code> is not half a set.`,
      { focus: "close", changed: ["ch"], eval: { expr: `")" && 0 > 0`, val: false } },
    );
  }
}

// One space-separated token: strip it (line 9), then test its length (line 10).
function wordStep(S: Rec, st: St, raw: string) {
  const word = letters(raw);
  st.tok = { raw, word };
  const dropped = raw.length - word.length;
  const what = dropped
    ? `Removed <b>${dropped}</b> non-letter${dropped === 1 ? "" : "s"}: <b>${esc(q(raw))}</b> becomes <b>${esc(q(word))}</b>. `
    : `Nothing to remove from <b>${esc(q(raw))}</b>. `;
  S(
    9,
    `${what}Only letters make a word, and the length is read <i>after</i> this, so punctuation cannot pad a short word into a long one.`,
    { focus: "word", changed: ["raw", "word"] },
  );
  const isLong = word.length >= 7;
  if (isLong) st.long++;
  S(
    10,
    isLong
      ? `<b>${word.length}</b> letters is at least 7, so <code class='inl'>long</code> becomes <b>${st.long}</b>.`
      : `<b>${word.length}</b> letter${word.length === 1 ? "" : "s"} is under 7, so this word does not count.`,
    {
      focus: isLong ? "inc" : "len",
      changed: isLong ? ["long"] : [],
      eval: { expr: `${word.length} >= 7`, val: isLong },
    },
  );
}

function trace(text: string): DbgStep[] {
  const steps: DbgStep[] = [];
  const st: St = { dashes: 0, open: 0, sets: 0, long: 0, ch: null, tok: null };

  const S: Rec = (line, note, x = {}) => {
    const vars: Record<string, unknown> = { text: q(text) };
    if (line >= 2) {
      vars["dashes"] = st.dashes; // `let dashes, open, sets, long` is line 2
      vars["open"] = st.open;
      vars["sets"] = st.sets;
      vars["long"] = st.long;
    }
    if (st.ch !== null) vars["ch"] = q(st.ch); // only while the character loop runs
    if (st.tok) {
      vars["raw"] = q(st.tok.raw); // only while the word loop runs
      if (st.tok.word !== null && line >= 9) vars["word"] = q(st.tok.word); // `const word` is line 9
    }
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.result,
      frames: [
        { title: `detectAI(${q(text)})`, vars, changed: x.changed ?? [], structs: [], ret: x.ret },
      ],
    });
  };

  S(
    1,
    `A string in, "AI" or "Human" out. Three separate things are counted (dashes, matched sets of parentheses, long words), and the string is flagged if <i>any</i> reaches its limit. So nothing needs to be decided until the counts are in.`,
    { focus: "arg" },
  );
  S(
    2,
    `Four tallies, all starting at zero. <code class='inl'>open</code> is not one of the three rules: it counts the parentheses currently open, so that a <code class='inl'>)</code> only becomes a <b>set</b> when there is a <code class='inl'>(</code> waiting for it.`,
    { focus: "init", changed: ["dashes", "open", "sets", "long"] },
  );
  const nChars = Array.from(text).length;
  S(
    3,
    `Scan all <b>${nChars}</b> character${nChars === 1 ? "" : "s"} once. This trace stops only on the three that matter, <code class='inl'>-</code>, <code class='inl'>(</code> and <code class='inl'>)</code>; every letter, space and other mark falls through all three tests and changes nothing.`,
    { focus: "ch" },
  );
  for (const c of Array.from(text).filter((x) => "-()".includes(x))) charStep(S, st, c);
  st.ch = null;

  const raws = text.split(" ");
  S(
    8,
    `Now the words. The statement separates them with single spaces, so <code class='inl'>split(" ")</code> gives <b>${raws.length}</b> token${raws.length === 1 ? "" : "s"}, punctuation still attached. <code class='inl'>raw</code> will be each one in turn.`,
    { focus: "raw" },
  );
  for (const raw of raws) wordStep(S, st, raw);
  st.tok = null;

  const { dashes, sets, long } = st;
  const ai = dashes >= 2 || sets >= 2 || long >= 3;
  S(
    12,
    `<b>Return ${ai ? '"AI"' : '"Human"'}.</b> Dashes <b>${dashes}</b> (limit 2), sets <b>${sets}</b> (limit 2), long words <b>${long}</b> (limit 3): ${ai ? "at least one counter is at its limit" : "none of the three is at its limit"}, and the verdict is an OR of the three.`,
    {
      focus: "ret",
      done: true,
      result: q(ai ? "AI" : "Human"),
      ret: { value: q(ai ? "AI" : "Human") },
      eval: { expr: `${dashes} >= 2 || ${sets} >= 2 || ${long} >= 3`, val: ai },
    },
  );
  return steps;
}

export default {
  n: 112,
  id: "ai-detector",
  title: "AI Detector",
  dates: ["2025-11-30"],
  statement: `Inspired by the release of ChatGPT on November 30, 2022. Given a string of one or more sentences, decide whether it was likely generated by AI. It is, if <b>any</b> of these hold: it contains <b>two or more dashes</b> (<code class="inl">-</code>); it contains <b>two or more sets of parentheses</b> (<code class="inl">()</code>, with text allowed inside); or it contains <b>three or more words with 7 or more letters</b>. Words are separated by a single space and consist only of letters (A-Z), so punctuation is not part of a word. Return <code class="inl">"AI"</code> if any rule matches, otherwise <code class="inl">"Human"</code>. <span class="rule">Example: <code class="inl">detectAI("The (excited) student was (coding) in the library.")</code> → <code class="inl">"AI"</code> (two sets of parentheses).</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(n) — two scans",
      approach: `Three counters and an OR. One loop over the characters counts dashes and matched sets of parentheses (an <code class='inl'>open</code> counter makes a <code class='inl'>)</code> a set only if a <code class='inl'>(</code> is waiting), and one loop over the space-separated tokens strips each to its letters and counts those of 7 or more. The strip comes <b>before</b> the length: <code class='inl'>(excited)</code> is 7 letters, and <code class='inl'>Clever,</code> is 6, not 7. Edit the text and watch the three counters fill; the one that trips is outlined red. 1 to 5 are freeCodeCamp's: each rule alone, plus one that sits one short on two rules. 6 to 8 are ours: five 6-letter words padded to 7 characters by commas (Human), hyphens inside compound words (a hyphen is a dash), and stray parentheses that never form a set.`,
      code: `// Three tallies of one string, then an OR of three thresholds. A "set" of parentheses is a
// matched pair, so open counts the brackets still waiting for their ")". A word is a
// space-separated token with every non-letter stripped BEFORE its length is read.
function detectAI(text: string): "AI" | "Human" {
  let dashes = 0, open = 0, sets = 0, long = 0;
  for (const ch of text) {
    if (ch === "-") dashes++;
    else if (ch === "(") open++;
    else if (ch === ")" && open > 0) { open--; sets++; }
  }
  for (const raw of text.split(" ")) {
    const word = raw.replace(/[^a-z]/gi, "");
    if (word.length >= 7) long++;
  }
  return dashes >= 2 || sets >= 2 || long >= 3 ? "AI" : "Human";
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `Both scans unrolled. Start on <b>case 2</b> (official, "Human"): line 4 counts the one dash, line 5 and line 6 turn <code class='inl'>(over)</code> into exactly one set, and the word loop finds only <b>hypersonic</b> at 7 letters, so every counter ends one short of its limit and line 12 reads false three times. <b>Case 5</b> trips on sets; <b>case 8</b> (ours) shows line 6 skipping a stray <code class='inl'>)</code>. Type any text. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            type: "text",
            label: "text =",
            value: OFFICIAL[1] ?? "",
            presets: CASES,
            hint: "any text; words are split on single spaces",
          },
        }),
    },
  ],
} satisfies Challenge;
