// #93 · Vowels and Consonants — a letter is one or the other, and everything else is neither.
// Read the string once, lower-case it so "A" and "a" are one case, then sort each character into a bucket:
//   not a letter  -> ignored (digits, spaces, "," and "!" belong to neither count)
//   a e i o u     -> vowels
//   any other letter -> consonants ("y" included, the prompt lists only five vowels)
// The one trap is the lazy else: "everything that is not a vowel is a consonant" counts the space in "Hello World"
// and says [3, 8]. The grader catches that on its first case, so unlike most traps in this gallery it is not hidden.
// ONE approach, deliberately. A regex (str.match(/[aeiou]/gi)) is the same single pass with the loop hidden, and
// counting vowels then taking letters minus vowels is the same two counts in another order: same answer, same O(n),
// nothing on screen to watch differ (CONTRIBUTING Tier 3 §1-§3).
// Shortcut: letters means a to z. "é" is skipped, which is outside the official set and the prompt's English letters.
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

// The 6 official freeCodeCamp cases in the grader's order, then three of ours.
//   1 "Hello World"        the space is not a letter: [3, 7], not [3, 8]
//   2 "JavaScript"         a capital J and S: case does not matter
//   3 "Python"             "y" is a consonant, a lone vowel "o"
//   4 "freeCodeCamp"       five vowels (e e o e a), one run of letters, mixed case
//   5 "Hello, World!"      a comma, a space and a "!" are all ignored
//   6 "The quick brown …"  the pangram: every letter once, 35 letters in all
//   7 "Why?"               ours: "y" is never a vowel here, and "?" is ignored: [0, 3]
//   8 "AEIOU"              ours: capitals count, and zero consonants is a real answer: [5, 0]
//   9 "2025-11-11"         ours: no letters at all, so [0, 0]; the lazy else would say 10 consonants
const CASES: { s: string; want?: [number, number] }[] = [
  { s: "Hello World", want: [3, 7] },
  { s: "JavaScript", want: [3, 7] },
  { s: "Python", want: [1, 5] },
  { s: "freeCodeCamp", want: [5, 7] },
  { s: "Hello, World!", want: [3, 7] },
  { s: "The quick brown fox jumps over the lazy dog.", want: [11, 24] },
  { s: "Why?" },
  { s: "AEIOU" },
  { s: "2025-11-11" },
];
const OFFICIAL = 6; // CASES[0..5] are freeCodeCamp's; the rest are ours.
const MAXLEN = 48; // the step-through shows at most this many characters (the longest official case is 44)

const isLetter = (ch: string) => ch >= "a" && ch <= "z";
const kind = (ch: string) => (!isLetter(ch) ? "x" : "aeiou".includes(ch) ? "v" : "c");
function count(str: string): [number, number] {
  let vowels = 0;
  let consonants = 0;
  for (const ch of str.toLowerCase()) {
    if (!isLetter(ch)) continue;
    if ("aeiou".includes(ch)) vowels++;
    else consonants++;
  }
  return [vowels, consonants];
}
// The tempting shortcut: every character that is not a vowel is a consonant.
const lazy = (s: string) => {
  const [v] = count(s);
  return [v, Array.from(s).length - v];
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
    .vc-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .vc-row { display:flex; flex-wrap:wrap; gap:4px; }
    .vc-t { min-width:26px; text-align:center; font:700 14px var(--mono); padding:5px 6px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); }
    .vc-t.v { border-color:var(--good); color:var(--good); }
    .vc-t.c { border-color:var(--accent); color:var(--accent); }
    .vc-t.x { border-style:dashed; opacity:.55; }
    .vc-tot { display:flex; flex-wrap:wrap; gap:8px; }
    .vc-r { font:12px var(--mono); padding:5px 10px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); align-self:flex-start; }
    .vc-r.hot { border-color:var(--danger); color:var(--danger); }
    .vc-r b { color:var(--text); }
    .vc-r.hot b { color:var(--danger); }
  `,
    ),
  );
}

function mount(host: HTMLElement) {
  ensureStyle();
  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "text";
  inp.value = CASES[0]?.s ?? "";
  inp.style.width = "380px";
  ctl.append(el("span", "ctl-label", "str ="), inp);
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
    const [v, c] = count(s);
    const [, lc] = lazy(s);
    out.innerHTML = "";
    const idx = CASES.findIndex((cs) => cs.s === s);
    const want = idx >= 0 && idx < OFFICIAL ? CASES[idx]?.want : undefined;
    const ok = want === undefined || (want[0] === v && want[1] === c);
    const wrap = el("div", "vc-wrap");

    const line = el("div", "result-line");
    line.append(
      el("span", `badge ${ok ? "ok" : "no"}`, `count(${esc(JSON.stringify(s))}) → [${v}, ${c}]`),
    );
    if (want !== undefined)
      line.append(el("span", "more", "matches freeCodeCamp's expected output"));
    wrap.append(line);

    const row = el("div", "vc-row");
    for (const ch of s) {
      const k = kind(ch.toLowerCase());
      const t = el("span", `vc-t ${k}`, esc(ch === " " ? "␣" : ch));
      t.title = k === "v" ? "vowel" : k === "c" ? "consonant" : "not a letter: ignored";
      row.append(t);
    }
    wrap.append(row);

    const tot = el("div", "vc-tot");
    tot.append(
      el("span", "opcount cool", `<span class="n">${v}</span> vowels`),
      el("span", "opcount", `<span class="n">${c}</span> consonants`),
    );
    wrap.append(tot);

    const hot = lc !== c;
    wrap.append(
      el(
        "div",
        `vc-r${hot ? " hot" : ""}`,
        `lazy "not a vowel = consonant" says <b>[${v}, ${lc}]</b>${hot ? " ✗" : ""}`,
      ),
    );
    wrap.append(el("div", "note", noteFor(s, v, c)));
    out.append(wrap);
  }
}

// What did THIS input exercise?
function noteFor(s: string, v: number, c: number) {
  const ignored = Array.from(s).filter((ch) => !isLetter(ch.toLowerCase())).length;
  const bits = [
    `${v + c} of ${Array.from(s).length} characters are letters: <b>${v}</b> vowels, <b>${c}</b> consonants.`,
  ];
  if (ignored > 0)
    bits.push(
      `${ignored} (dashed) are not letters, so they join neither count. Calling them consonants is the one mistake this problem sets up.`,
    );
  if (/[A-Z]/u.test(s))
    bits.push('Capitals are folded to lower case first, so "E" is a vowel just like "e".');
  if (/y/iu.test(s))
    bits.push("\"y\" is not in <code class='inl'>aeiou</code>, so it is a consonant.");
  return bits.join(" ");
}

// ── STEP — one pass, one bucket per letter ───────────────────────────────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">count</span>(<span class="tok" data-t="arg">str</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">let</span> <span class="tok" data-t="v">vowels</span> = <span class="tok" data-t="zero">0</span>, <span class="tok" data-t="c">consonants</span> = <span class="tok" data-t="zero">0</span>;`,
  },
  {
    ln: 3,
    html: `  <span class="k">for</span> (<span class="k">const</span> <span class="tok" data-t="ch">ch</span> <span class="k">of</span> str.<span class="fn">toLowerCase</span>()) {`,
  },
  {
    ln: 4,
    html: `    <span class="k">if</span> (<span class="tok" data-t="letter">ch &lt; <span class="st">"a"</span> || ch &gt; <span class="st">"z"</span></span>) <span class="k">continue</span>;`,
  },
  {
    ln: 5,
    html: `    <span class="k">if</span> (<span class="tok" data-t="vowel"><span class="st">"aeiou"</span>.<span class="fn">includes</span>(ch)</span>) <span class="tok" data-t="incv">vowels++</span>;`,
  },
  {
    ln: 6,
    html: `    <span class="k">else</span> <span class="tok" data-t="incc">consonants++</span>;`,
  },
  { ln: 7, html: `  }` },
  {
    ln: 8,
    html: `  <span class="k">return</span> <span class="tok" data-t="ret">[vowels, consonants]</span>;`,
  },
  { ln: 9, html: `}` },
];

function trace(input: string) {
  const s = Array.from(input).slice(0, MAXLEN).join("");
  const chars = Array.from(s.toLowerCase());
  const [tv, tc] = count(s);
  const result = `[${tv}, ${tc}]`;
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
      ch?: string; // the character the loop is on
      v?: string[]; // vowels found so far
      c?: string[]; // consonants found so far
    } = {},
  ) => {
    const v = x.v ?? [];
    const c = x.c ?? [];
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = { str: q(s) };
    if (line >= 2) {
      vars["vowels"] = v.length;
      vars["consonants"] = c.length;
    }
    if (line >= 3 && line <= 6 && x.ch !== undefined) vars["ch"] = q(x.ch);
    const structs: { label: string; items: string[]; newest?: boolean }[] = [];
    if (line >= 2) {
      structs.push(
        { label: "vowels", items: v, newest: x.changed?.includes("vowels") === true },
        {
          label: "consonants",
          items: c,
          newest: x.changed?.includes("consonants") === true,
        },
      );
    }
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? result : undefined,
      frames: [
        {
          title: `count(${q(s)})`,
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
    s === ""
      ? `The string is empty, so there is nothing to count: both totals will stay 0.`
      : `A string of ${chars.length} characters comes in${input.length > s.length ? ` (the trace stops at the first ${MAXLEN})` : ""}. Only <b>letters</b> are counted, split into five vowels and everything else. Anything that is not a letter belongs to neither total.`,
    { focus: "arg" },
  );
  S(
    2,
    `Two tallies start at 0, one per bucket. They are separate numbers because the answer is a pair, and because a non-letter must be able to touch neither of them.`,
    { focus: "v", changed: ["vowels", "consonants"] },
  );
  const v: string[] = [];
  const c: string[] = [];
  for (const ch of chars) {
    S(
      3,
      `Take <b>${esc(ch === " " ? "␣ (space)" : ch)}</b>. The string was lower-cased first, so a capital has already become its small letter and only one case needs testing.`,
      { focus: "ch", changed: ["ch"], ch, v: [...v], c: [...c] },
    );
    const letter = isLetter(ch);
    S(
      4,
      letter
        ? `<b>${esc(ch)}</b> sits between "a" and "z", so it is a letter and falls through to the vowel test.`
        : `<b>${esc(ch === " " ? "␣" : ch)}</b> is not between "a" and "z": a space, a digit or punctuation. <code class='inl'>continue</code> skips it, so it is not mistaken for a consonant.`,
      {
        focus: "letter",
        ch,
        v: [...v],
        c: [...c],
        eval: { expr: `ch < "a" || ch > "z"`, val: !letter },
      },
    );
    if (!letter) continue;
    const isV = "aeiou".includes(ch);
    S(
      5,
      isV
        ? `<b>${esc(ch)}</b> is in <code class='inl'>"aeiou"</code>: a vowel. The vowel tally goes to <b>${v.length + 1}</b>.`
        : `<b>${esc(ch)}</b> is not in <code class='inl'>"aeiou"</code>, so the <code class='inl'>else</code> on the next line takes it.`,
      {
        focus: isV ? "incv" : "vowel",
        changed: isV ? ["vowels"] : [],
        ch,
        v: isV ? [...v, ch] : [...v],
        c: [...c],
        eval: { expr: `"aeiou".includes(ch)`, val: isV },
      },
    );
    if (isV) {
      v.push(ch);
      continue;
    }
    c.push(ch);
    S(
      6,
      `A letter that is not a vowel is a consonant${ch === "y" ? " (<b>y</b> is a consonant here: the prompt names only a, e, i, o, u)" : ""}. The consonant tally goes to <b>${c.length}</b>.`,
      { focus: "incc", changed: ["consonants"], ch, v: [...v], c: [...c] },
    );
  }
  S(
    8,
    `The string is used up. The pair is <b>[${tv}, ${tc}]</b>: ${v.length + c.length} letters out of ${chars.length} characters.${
      chars.length - v.length - c.length > 0
        ? ` The other ${chars.length - v.length - c.length} were skipped, which is why a lazy "not a vowel" rule would have reported ${chars.length - v.length} consonants.`
        : ""
    }`,
    { focus: "ret", v, c, done: true },
  );
  return steps;
}

export default {
  n: 93,
  id: "vowels-and-consonants",
  title: "Vowels and Consonants",
  dates: ["2025-11-11"],
  statement: `Given a string, return an array with the number of vowels and number of consonants in the string. <ul><li>Vowels consist of <code class="inl">a</code>, <code class="inl">e</code>, <code class="inl">i</code>, <code class="inl">o</code>, <code class="inl">u</code> in any case.</li><li>Consonants consist of all other letters in any case.</li><li>Ignore any non-letter characters.</li></ul> <span class="rule">Example: <code class="inl">count("Hello World")</code> → <code class="inl">[3, 7]</code>.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(n)",
      approach: `One pass over the lower-cased string. A character that is not a letter is skipped, a letter in <code class='inl'>"aeiou"</code> is a vowel, and any other letter is a consonant. Skipping first is the whole trick: in <code class='inl'>"Hello World"</code> the space would otherwise be the eighth "consonant", and the red line shows the lazy <i>not a vowel = consonant</i> rule failing exactly that way. Tiles are green for vowels, blue for consonants, dashed for ignored characters. Cases 1 to 6 are freeCodeCamp's; 7 to 9 are ours: <b>Why?</b> (y is a consonant), <b>AEIOU</b> (no consonants at all) and <b>2025-11-11</b> (no letters at all). Type your own string.`,
      code: `// One pass: ignore non-letters, then bucket each letter as a vowel or a consonant.
function count(str: string): [number, number] {
  let vowels = 0, consonants = 0;
  for (const ch of str.toLowerCase()) {
    if (ch < "a" || ch > "z") continue;      // digits, spaces, punctuation: neither count
    if ("aeiou".includes(ch)) vowels++;
    else consonants++;
  }
  return [vowels, consonants];
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `Three steps per letter, two per ignored character. Start on <b>case 1</b>: the space between the words takes the <code class='inl'>continue</code> branch and never reaches either tally. <b>Case 3</b> (Python) shows <b>y</b> landing in the consonants. <b>Case 9</b> is ours and has no letters, so the tallies never move from 0. The trace follows the first ${MAXLEN} characters of whatever you type. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            type: "text",
            label: "str =",
            value: CASES[0]?.s ?? "",
            presets: CASES.map((cs) => cs.s),
            hint: `${OFFICIAL} official, ${CASES.length - OFFICIAL} ours; first ${MAXLEN} characters`,
          },
        }),
    },
  ],
} satisfies Challenge;
