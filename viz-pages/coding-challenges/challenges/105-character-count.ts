// #105 · Character Count — fold the case, count a-z, then sort the letters.
// Three decisions, each of which an official case checks: (1) "Treat upper and lowercase as the same" means
// fold the case BEFORE counting, so "I" and "i" land in one bucket; (2) "ignore numbers, spaces, punctuation"
// means count a-z only and let everything else fall through the if; (3) "in alphabetical order" is the order of
// the LETTERS, not of first appearance and not of the counts, so the tally is sorted once, at the end.
// Sorting is safe here because every key is a single lowercase a-z letter: the default .sort() is a code-unit
// sort, and for one-character a-z strings that IS alphabetical (contrast #309, where numbers made it a trap).
// What each wrong rule does on the official set, which the demo's rule toggle shows:
//   keep case          "hello world" still passes (all lowercase) but "I love coding challenges!" and
//                      "// TODO: ... ASAP!" split "i" from "I" and "t" from "T", and the default sort puts
//                      every capital before every lowercase letter, so the answer fails the grader.
//   first-seen order   a Map remembers insertion order, so skipping the sort returns "h 1, e 1, l 3, ..." for
//                      "hello world" where the grader wants "d 1, e 1, h 1, ...".
// The three official cases cover case folding, punctuation and ordering; the extra three are ours:
// "Mississippi" (alphabetical order is not count order: i 4, m 1, p 2, s 4), "AaBb" (case folding alone
// decides the counts) and "123 !?" (no letters at all, so the answer is the empty array).
// ONE approach, deliberately. A 26-slot array indexed by charCode - 97 gets the alphabetical order for free
// and skips the sort, but with at most 26 keys the sort is nothing, so there is no cost gap anyone could see
// on screen, and it is the same tally in different storage (CONTRIBUTING Tier 3 §1-§3).
import { el, esc, mountDebugger, must } from "./lib/shared.js";
import type { Challenge, DbgStep, DbgStruct } from "./lib/shared.js";

// The 3 official freeCodeCamp cases in the grader's order, then three of ours.
//   1 "hello world"                              d e h l o r w     l is 3, o is 2: a repeated letter counts
//   2 "I love coding challenges!"                a c d e g ...     capital "I" and lowercase "i" are one letter
//   3 "// TODO: Complete this challenge ASAP!"   a c d e g ...     symbols, a colon and ALL CAPS all handled
//   4 "Mississippi"                              i m p s           ours: sorted by letter, not by count
//   5 "AaBb"                                     a b               ours: nothing but case folding
//   6 "123 !?"                                   (empty)           ours: no letters at all
const CASES: { s: string; want?: string[] }[] = [
  { s: "hello world", want: ["d 1", "e 1", "h 1", "l 3", "o 2", "r 1", "w 1"] },
  {
    s: "I love coding challenges!",
    want: ["a 1", "c 2", "d 1", "e 3", "g 2", "h 1", "i 2", "l 3", "n 2", "o 2", "s 1", "v 1"],
  },
  {
    s: "// TODO: Complete this challenge ASAP!",
    want: [
      "a 3",
      "c 2",
      "d 1",
      "e 4",
      "g 1",
      "h 2",
      "i 1",
      "l 3",
      "m 1",
      "n 1",
      "o 3",
      "p 2",
      "s 2",
      "t 3",
    ],
  },
  { s: "Mississippi" },
  { s: "AaBb" },
  { s: "123 !?" },
];
const OFFICIAL = 3; // CASES[0..2] are freeCodeCamp's; the rest are ours.

// Three rules for producing the array. Only the first is correct.
const MODES = [
  { label: "fold case, sort letters (solution)", fold: true, sort: true },
  { label: "keep case", fold: false, sort: true },
  { label: "first-seen order (no sort)", fold: true, sort: false },
];
type Mode = (typeof MODES)[number];

// The tally under a rule: [letter, count] pairs in the order that rule returns them.
function tally(s: string, m: Mode): [string, number][] {
  const counts = new Map<string, number>();
  for (const ch of m.fold ? s.toLowerCase() : s)
    if (/[a-z]/iu.test(ch)) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  const keys = [...counts.keys()];
  if (m.sort) keys.sort();
  return keys.map((k) => [k, counts.get(k) ?? 0]);
}
const BEST = must(MODES[0]);
const solve = (s: string) => tally(s, BEST).map(([k, n]) => `${k} ${n}`);
const asArr = (t: [string, number][]) => t.map(([k, n]) => `${k} ${n}`);

const q = (s: string) => JSON.stringify(s);
const qa = (a: string[]) => `[${a.map(q).join(", ")}]`;

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .chc-wrap { display:flex; flex-direction:column; gap:11px; }
    .chc-chip { white-space:pre; }
    .chc-tiles { display:flex; flex-wrap:wrap; gap:3px; }
    .chc-t { min-width:22px; height:28px; display:inline-flex; align-items:center; justify-content:center; border:1px solid var(--good); border-radius:6px; background:color-mix(in srgb, var(--good) 10%, transparent); font:700 13px var(--mono); white-space:pre; }
    .chc-t.skip { border-color:var(--border); background:transparent; color:var(--muted); font-weight:400; opacity:.6; }
    .chc-t.fold { border-color:var(--warn); }
    .chc-rows { display:flex; flex-direction:column; gap:4px; }
    .chc-row { display:grid; grid-template-columns:28px minmax(0,1fr) 30px 70px; align-items:center; gap:10px; padding:4px 10px; border:1px solid var(--border); border-radius:9px; background:var(--panel-2); }
    .chc-row.bad { border-color:var(--danger); background:color-mix(in srgb, var(--danger) 10%, transparent); }
    .chc-l { font:700 14px var(--mono); }
    .chc-bar { height:12px; border-radius:6px; background:var(--panel); overflow:hidden; }
    .chc-bar i { display:block; height:100%; background:var(--accent); }
    .chc-n { font:700 13px var(--mono); text-align:right; }
    .chc-tag { font:700 10px var(--mono); letter-spacing:.06em; text-transform:uppercase; color:var(--muted); }
    .chc-cmp { font:12px var(--sans); color:var(--muted); padding:5px 10px; border:1px dashed var(--border); border-radius:8px; }
    .chc-cmp b { font-family:var(--mono); color:var(--text); }
    .chc-cmp.split { color:var(--danger); border-color:var(--danger); border-style:solid; background:color-mix(in srgb, var(--danger) 10%, transparent); }
    .chc-cmp.split b { color:var(--danger); }
  `,
    ),
  );
}

function mount(host: HTMLElement) {
  ensureStyle();
  let mode = 0;

  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "text";
  inp.value = CASES[1]?.s ?? "";
  inp.style.width = "340px";
  ctl.append(el("span", "ctl-label", "sentence ="), inp);

  // Chips come off CASES, so a case added there can never go unreachable here.
  const pre = el("div", "controls");
  CASES.forEach((c, i) => {
    const b = el("button", "chip chc-chip", esc(q(c.s)));
    b.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    b.addEventListener("click", () => {
      inp.value = c.s;
      render();
    });
    pre.append(b);
  });

  const mod = el("div", "controls");
  mod.append(el("span", "ctl-label", "rule"));
  const modChips = MODES.map((m, i) => {
    const c = el("button", "chip" + (i ? " bad" : " good"), m.label);
    c.addEventListener("click", () => {
      mode = i;
      render();
    });
    mod.append(c);
    return c;
  });

  const out = el("div");
  host.append(ctl, pre, mod, out);
  inp.addEventListener("input", render);
  render();

  function render() {
    modChips.forEach((c, i) => {
      c.classList.toggle("on", i === mode);
    });
    const raw = inp.value;
    const m = MODES[mode] ?? BEST;
    const t = tally(raw, m);
    const result = asArr(t);
    const official = CASES.find((c) => c.s === raw)?.want;
    const want = official ?? solve(raw);
    const ok = qa(result) === qa(want);
    const sorted = solve(raw);

    out.innerHTML = "";
    const wrap = el("div", "chc-wrap");

    const line = el("div", "result-line");
    line.append(
      el(
        "span",
        `badge ${ok ? "ok" : "no"}`,
        `countCharacters(${esc(q(raw))}) → ${esc(qa(result))}`,
      ),
    );
    if (official)
      line.append(
        el(
          "span",
          "chc-cmp" + (ok ? "" : " split"),
          ok
            ? `matches freeCodeCamp's expected array`
            : `freeCodeCamp expects <b>${esc(qa(official))}</b> — this rule fails the grader`,
        ),
      );
    else if (!ok)
      line.append(el("span", "chc-cmp split", `the solution returns <b>${esc(qa(want))}</b>`));
    wrap.append(line);

    // Every character of the input, shown as the rule sees it: counted, or let through the if.
    const tiles = el("div", "chc-tiles");
    for (const ch of raw) {
      const isLetter = /[a-z]/iu.test(ch);
      const folded = m.fold && isLetter && ch !== ch.toLowerCase();
      tiles.append(
        el(
          "span",
          "chc-t" + (isLetter ? "" : " skip") + (folded ? " fold" : ""),
          esc(folded ? ch.toLowerCase() : ch === " " ? "·" : ch),
        ),
      );
    }
    wrap.append(tiles);
    wrap.append(
      el(
        "div",
        "muted",
        `Green tiles are counted; faint tiles (· is a space) fall through the <code class="inl">if</code>${m.fold ? "; amber tiles were capitals, folded to lowercase first" : ""}.`,
      ),
    );

    const top = Math.max(1, ...t.map(([, n]) => n));
    const rows = el("div", "chc-rows");
    t.forEach(([k, n], i) => {
      const inPlace = sorted[i] === `${k} ${n}`;
      rows.append(
        el(
          "div",
          "chc-row" + (inPlace ? "" : " bad"),
          `<span class="chc-l">${esc(k)}</span>` +
            `<span class="chc-bar"><i style="width:${(n / top) * 100}%"></i></span>` +
            `<span class="chc-n">${n}</span>` +
            `<span class="chc-tag">${inPlace ? "" : "out of place"}</span>`,
        ),
      );
    });
    if (t.length === 0) rows.append(el("span", "muted", "(no letters, so no rows)"));
    wrap.append(rows);

    wrap.append(el("div", "note", noteFor(raw, mode, t, ok)));
    out.append(wrap);
  }
}

// What did THIS input exercise? Every branch names a different rule.
function noteFor(raw: string, mode: number, t: [string, number][], ok: boolean) {
  const letters = t.reduce((a, [, n]) => a + n, 0);
  if (mode === 1)
    return ok
      ? `No capital letters in this input, so keeping the case changes nothing here. Try <code class='inl'>"I love coding challenges!"</code>: <b>I</b> and <b>i</b> become two rows, and the default sort puts every capital before every lowercase letter.`
      : `Without <code class='inl'>toLowerCase()</code> a capital is its own key: the rows read <b>${esc(t.map(([k]) => k).join(" "))}</b>, so a letter written both ways (<b>I</b> and <b>i</b>) is split across two rows, a capital keeps its capital in the output, and the default sort puts every capital before every lowercase letter. The statement says upper and lowercase are the same letter and that every returned letter is lowercase, so the case has to be folded <b>before</b> counting.`;
  if (mode === 2)
    return ok
      ? `This input already happens to list its letters in alphabetical order the first time each appears, so skipping the sort gets away with it. Try <code class='inl'>"hello world"</code>.`
      : `A <code class='inl'>Map</code> remembers the order keys were first inserted, so without a sort the array comes out as <b>${esc(t.map(([k]) => k).join(" "))}</b>, the order the letters first show up in the text. The statement asks for alphabetical order, so the keys are sorted once, after the loop.`;
  if (t.length === 0)
    return `Nothing in <b>${esc(q(raw))}</b> is a letter, so the <code class='inl'>if</code> never lets anything into the Map and the answer is the empty array <code class='inl'>[]</code>. The statement says not to report letters that are not in the string, and this is what that looks like at the limit.`;
  if (/[A-Z]/u.test(raw))
    return `<b>${letters}</b> letters across <b>${t.length}</b> distinct ones, and the capitals are folded into the same buckets as the lowercase: that is the amber tiles. The output is in <b>letter</b> order (${esc(t.map(([k]) => k).join(" "))}), never ordered by how many times a letter appears; <code class='inl'>sort()</code> on single a-z characters is alphabetical.`;
  return `<b>${letters}</b> letters, <b>${t.length}</b> distinct ones, one <code class='inl'>"letter count"</code> string each. Everything that is not a letter falls through the <code class='inl'>if</code>, then the keys are sorted once at the end.`;
}

// ── STEP — one character per pass ───────────────────────────────────────────
const tok = (t: string, html: string) => `<span class="tok" data-t="${t}">${html}</span>`;
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">countCharacters</span>(${tok("arg", "sentence")}) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> ${tok("counts", "counts = <span class='k'>new</span> <span class='fn'>Map</span>()")};`,
  },
  {
    ln: 3,
    html: `  <span class="k">for</span> (<span class="k">const</span> ${tok("ch", "ch")} <span class="k">of</span> sentence.<span class="fn">toLowerCase</span>()) {`,
  },
  {
    ln: 4,
    html: `    <span class="k">if</span> (${tok("cmp", "ch &gt;= <span class='st'>\"a\"</span> &amp;&amp; ch &lt;= <span class='st'>\"z\"</span>")})`,
  },
  {
    ln: 5,
    html: `      ${tok("set", "counts.<span class='fn'>set</span>(ch, (counts.<span class='fn'>get</span>(ch) ?? 0) + 1)")};`,
  },
  { ln: 6, html: `  }` },
  {
    ln: 7,
    html: `  <span class="k">const</span> ${tok("letters", "letters = [...counts.<span class='fn'>keys</span>()].<span class='fn'>sort</span>()")};`,
  },
  {
    ln: 8,
    html: `  <span class="k">return</span> ${tok("ret", "letters.<span class='fn'>map</span>((k) =&gt; <span class='st'>`${k} ${counts.get(k)}`</span>)")};`,
  },
  { ln: 9, html: `}` },
];

function trace(sentence: string): DbgStep[] {
  const steps: DbgStep[] = [];
  const counts = new Map<string, number>();
  const folded = sentence.toLowerCase();
  const chars = Array.from(folded);
  let ch: string | null = null;
  let letters: string[] | null = null;

  const S = (
    line: number,
    note: string,
    x: {
      focus?: string | undefined;
      changed?: string[] | undefined;
      eval?: { expr: string; val: boolean } | undefined;
      done?: boolean | undefined;
      result?: string | undefined;
    } = {},
  ) => {
    const vars: Record<string, unknown> = { sentence: q(sentence) };
    if (line >= 2) vars["counts"] = `{${[...counts].map(([k, n]) => `${k}: ${n}`).join(", ")}}`; // `const counts` is line 2
    if (ch !== null) vars["ch"] = q(ch); // only while the loop body is running
    if (letters) vars["letters"] = qa(letters); // `const letters` is line 7
    const structs: DbgStruct[] = [];
    if (line >= 2)
      structs.push({ label: "counts", items: [...counts].map(([k, n]) => `${k}:${n}`) });
    if (letters) structs.push({ label: "letters", items: letters });
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.result,
      frames: [
        {
          title: `countCharacters(${q(sentence)})`,
          vars,
          changed: x.changed ?? [],
          structs,
          ret: x.done ? { value: x.result } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `A sentence in, an array of <code class='inl'>"letter count"</code> strings out. Three rules are hiding in the statement: count <b>a-z only</b>, treat <b>upper and lowercase as one</b>, and return the letters in <b>alphabetical</b> order. A Map holds the tally because the keys are not known in advance, and the sorting waits until the counting is done.`,
    { focus: "arg" },
  );
  S(
    2,
    `<code class='inl'>counts</code> starts empty. A letter gets a key only when it first shows up, which is why the answer never contains a letter that is not in the string.`,
    { focus: "counts", changed: ["counts"] },
  );

  chars.forEach((c, i) => {
    ch = c;
    const orig = Array.from(sentence)[i] ?? c;
    const capital = orig !== c;
    S(
      3,
      `Character <b>${i + 1}</b> of ${chars.length}: <b>${esc(q(c))}</b>${capital ? ` (it was <b>${esc(q(orig))}</b>; <code class='inl'>toLowerCase()</code> folded it before the loop, so it will join the lowercase letters)` : ""}. The sentence was lowercased once, up front, so every comparison below is against lowercase only.`,
      { focus: "ch", changed: ["ch"] },
    );
    const isLetter = c >= "a" && c <= "z";
    S(
      4,
      isLetter
        ? `<b>${esc(q(c))}</b> is between "a" and "z", so it is a letter and gets counted.`
        : `<b>${esc(q(c))}</b> is not between "a" and "z", so the <code class='inl'>if</code> skips it. Spaces, digits and punctuation never reach the Map, which is all "ignore numbers, spaces, punctuation" needs.`,
      { focus: "cmp", eval: { expr: `${q(c)} >= "a" && ${q(c)} <= "z"`, val: isLetter } },
    );
    if (isLetter) {
      const before = counts.get(c) ?? 0;
      counts.set(c, before + 1);
      S(
        5,
        before
          ? `<b>${esc(c)}</b> is already in the Map with ${before}, so it goes to <b>${before + 1}</b>.`
          : `First <b>${esc(c)}</b>: <code class='inl'>counts.get("${esc(c)}")</code> is <code class='inl'>undefined</code>, <code class='inl'>?? 0</code> turns that into 0, and the count becomes <b>1</b>.`,
        { focus: "set", changed: ["counts"] },
      );
    }
  });
  ch = null;

  letters = [...counts.keys()].toSorted();
  S(
    7,
    letters.length > 0
      ? `Counting is done, but the keys are still in the order they were first seen. <code class='inl'>.sort()</code> puts them in alphabetical order: <b>${esc(letters.join(" "))}</b>. A default sort compares code units, which for single lowercase a-z characters <i>is</i> alphabetical (no numbers in play, so #309's trap does not apply). The order is of the <b>letters</b>, not of the counts.`
      : `The Map is empty, so there are no letters to sort: <code class='inl'>letters</code> is <code class='inl'>[]</code>.`,
    { focus: "letters", changed: ["letters"] },
  );
  const result = letters.map((k) => `${k} ${counts.get(k)}`);
  S(
    8,
    `<b>Return ${esc(qa(result))}.</b> Each key becomes <code class='inl'>"letter count"</code> in that sorted order${result.length > 0 ? "" : "; with no letters it is the empty array"}. One pass over the characters plus one sort of at most 26 keys.`,
    { focus: "ret", done: true, result: qa(result) },
  );
  return steps;
}

export default {
  n: 105,
  id: "character-count",
  title: "Character Count",
  dates: ["2025-11-23"],
  statement: `Given a sentence string, return an array with a count of each character in <b>alphabetical order</b>. Treat upper and lowercase letters as the same letter when counting. Ignore numbers, spaces, punctuation, etc. Return the count and letter in the format <code class="inl">"letter count"</code>, for instance <code class="inl">"a 3"</code>. All returned letters should be lowercase, and do not return a count of letters that are not in the given string. <span class="rule">Example: <code class="inl">countCharacters("hello world")</code> → <code class="inl">["d 1", "e 1", "h 1", "l 3", "o 2", "r 1", "w 1"]</code>.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(n + k log k) — k ≤ 26 letters",
      approach: `Lowercase the sentence once, then walk it, letting only a-z into a Map of counts: digits, spaces and punctuation fall through the <code class='inl'>if</code>. After the loop, sort the <b>letters</b> and format each as <code class='inl'>"letter count"</code>. For one-character a-z keys the default <code class='inl'>.sort()</code> is alphabetical, so no comparator is needed. Use the rule toggle on the official cases: <b>keep case</b> splits <b>I</b> from <b>i</b> in <code class='inl'>"I love coding challenges!"</code> and fails the grader, and <b>first-seen order</b> fails <code class='inl'>"hello world"</code> because a Map remembers insertion order. Cases 1 to 3 are freeCodeCamp's; <b>"Mississippi"</b> (letter order is not count order), <b>"AaBb"</b> (only case folding) and <b>"123 !?"</b> (no letters, so <code class='inl'>[]</code>) are ours. Type any sentence.`,
      code: `// Fold the case first, count only a-z, and sort the letters (not the counts) at the end.
function countCharacters(sentence: string): string[] {
  const counts = new Map<string, number>();
  for (const ch of sentence.toLowerCase()) {
    if (ch >= "a" && ch <= "z") counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }
  // single lowercase a-z keys: the default code-unit sort IS alphabetical
  return [...counts.keys()].sort().map((k) => \`\${k} \${counts.get(k)}\`);
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `The loop unrolled, one character per pass: the <code class='inl'>for</code> reads it, the <code class='inl'>if</code> decides whether it is a letter, and the <code class='inl'>set</code> bumps its count. Watch the <b>counts</b> struct grow in first-seen order, then line 7 sort it. Start on <b>"hello world"</b> (official 1: the space is skipped, <b>l</b> reaches 3), or <b>"I love coding challenges!"</b> for the capital <b>I</b> folding into <b>i</b>. <b>"Mississippi"</b>, <b>"AaBb"</b> and <b>"123 !?"</b> are ours; the last one never reaches line 5. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            type: "text",
            label: "sentence =",
            value: CASES[0]?.s ?? "",
            presets: CASES.map((c) => c.s),
            hint: "any sentence",
          },
        }),
    },
  ],
} satisfies Challenge;
