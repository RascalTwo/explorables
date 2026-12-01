// #106 · Message Validator — equal lengths first, then every pair matches.
// "Each word starts with the corresponding letter, in order" is two checks, not one: (1) there is exactly one
// validator letter per word, and (2) word i starts with letter i, ignoring case. Check (1) is the part people
// forget, because the words and the letters line up perfectly as far as the shorter of the two goes:
//   "Coding challenge are boring." / "cca"   C-c, c-c, a-a all match, but there are 4 words and 3 letters: false.
//   "The quick ... lazy dog." / "TQBFJOTLDT" nine words match nine letters, the tenth letter has no word: false.
// So a loop that walks only the words passes the first and fails the second; a loop that walks only the letters
// passes the second and fails the first. The demo's rule toggle shows both, each failing exactly one official case.
// Everything else is incidental: the trailing "." on "dog." never matters because only the FIRST character of a
// word is read, and the split is on a single space, as the statement promises.
// Cases 1 to 5 are freeCodeCamp's, in the grader's order; case 6 ("apple banana cherry" / "abd") is ours, the one
// input that is rejected by a LETTER mismatch rather than by a length mismatch, after two words already matched.
// ONE approach, deliberately. Building the acronym with map/join and comparing the two strings is the same
// walk respelled (it even does it for every word before looking), and the early return is the only thing a
// debugger can show that it cannot (CONTRIBUTING Tier 3 §1-§2).
import { el, esc, mountDebugger, must } from "./lib/shared.js";
import type { Challenge, DbgStep, DbgStruct } from "./lib/shared.js";

// The 5 official freeCodeCamp cases in the grader's order, then one of ours.
//   1 "hello world" / "hw"                              true   the plain case
//   2 "ALL CAPITAL LETTERS" / "acl"                     true   case is ignored on both sides
//   3 "Coding challenge are boring." / "cca"            false  every letter matches, but 4 words against 3 letters
//   4 "The quick brown fox ... lazy dog." / "TQBFJOTLD" true   nine of each, validator in capitals, trailing "."
//   5 "The quick brown fox ... lazy dog." / "TQBFJOTLDT" false  nine words, ten letters: the extra T has no word
//   6 "apple banana cherry" / "abd"                     false  ours: lengths agree, and the third pair is c against d
const FOX = "The quick brown fox jumps over the lazy dog.";
const CASES: { msg: string; val: string; want?: boolean }[] = [
  { msg: "hello world", val: "hw", want: true },
  { msg: "ALL CAPITAL LETTERS", val: "acl", want: true },
  { msg: "Coding challenge are boring.", val: "cca", want: false },
  { msg: FOX, val: "TQBFJOTLD", want: true },
  { msg: FOX, val: "TQBFJOTLDT", want: false },
  { msg: "apple banana cherry", val: "abd" },
];
const OFFICIAL = 5; // CASES[0..4] are freeCodeCamp's; the rest are ours.

// Three rules for the verdict. `words` / `letters` say which kind of leftover counts against the message.
// Only the first is correct.
const MODES = [
  { label: "lengths equal, then every pair (solution)", extraWord: true, extraLetter: true },
  { label: "walk the words only", extraWord: true, extraLetter: false },
  { label: "walk the letters only", extraWord: false, extraLetter: true },
];
type Mode = (typeof MODES)[number];

type Col = {
  word?: string | undefined;
  letter?: string | undefined;
  kind: "ok" | "bad" | "xword" | "xletter";
};
// One column per position: the word, the validator letter, and how they relate.
function columns(msg: string, val: string): Col[] {
  const words = msg.split(" ");
  const letters = Array.from(val);
  const n = Math.max(words.length, letters.length);
  return Array.from({ length: n }, (_, i) => {
    const word = words[i];
    const letter = letters[i];
    if (word === undefined) return { letter, kind: "xletter" as const };
    if (letter === undefined) return { word, kind: "xword" as const };
    const same = word.charAt(0).toLowerCase() === letter.toLowerCase();
    return { word, letter, kind: same ? ("ok" as const) : ("bad" as const) };
  });
}
// A column counts against the message unless this rule ignores its kind of leftover.
const fails = (c: Col, m: Mode) =>
  c.kind === "bad" ||
  (c.kind === "xword" && m.extraWord) ||
  (c.kind === "xletter" && m.extraLetter);
const verdict = (msg: string, val: string, m: Mode) => !columns(msg, val).some((c) => fails(c, m));
const BEST = must(MODES[0]);

const q = (s: string) => JSON.stringify(s);

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .mvl-wrap { display:flex; flex-direction:column; gap:11px; }
    .mvl-chip { white-space:pre; }
    .mvl-cols { display:flex; flex-wrap:wrap; gap:6px; }
    .mvl-col { display:flex; flex-direction:column; align-items:center; gap:4px; min-width:76px; padding:6px 8px; border:1px solid var(--border); border-radius:9px; background:var(--panel-2); }
    .mvl-col.ok { border-color:var(--good); background:color-mix(in srgb, var(--good) 10%, transparent); }
    .mvl-col.bad, .mvl-col.counts { border-color:var(--danger); background:color-mix(in srgb, var(--danger) 10%, transparent); }
    .mvl-col.ignored { border-style:dashed; border-color:var(--warn); opacity:.7; }
    .mvl-w { font:13px var(--mono); white-space:pre; min-height:1.3em; }
    .mvl-w b { font-size:16px; color:var(--accent); }
    .mvl-l { font:700 16px var(--mono); min-height:1.3em; }
    .mvl-s { font:700 10px var(--mono); letter-spacing:.06em; text-transform:uppercase; color:var(--muted); }
    .mvl-col.ok .mvl-s { color:var(--good); }
    .mvl-col.bad .mvl-s, .mvl-col.counts .mvl-s { color:var(--danger); }
    .mvl-col.ignored .mvl-s { color:var(--warn); }
    .mvl-cmp { font:12px var(--sans); color:var(--muted); padding:5px 10px; border:1px dashed var(--border); border-radius:8px; }
    .mvl-cmp b { font-family:var(--mono); color:var(--text); }
    .mvl-cmp.split { color:var(--danger); border-color:var(--danger); border-style:solid; background:color-mix(in srgb, var(--danger) 10%, transparent); }
    .mvl-cmp.split b { color:var(--danger); }
  `,
    ),
  );
}

function mount(host: HTMLElement) {
  ensureStyle();
  let mode = 0;

  const ctl = el("div", "controls");
  const msg = el("input");
  msg.type = "text";
  msg.style.width = "320px";
  const val = el("input");
  val.type = "text";
  val.style.width = "130px";
  ctl.append(
    el("span", "ctl-label", "message ="),
    msg,
    el("span", "ctl-label", "validator ="),
    val,
  );

  // Chips come off CASES, so a case added there can never go unreachable here.
  const pre = el("div", "controls");
  const load = (c: (typeof CASES)[number]) => {
    msg.value = c.msg;
    val.value = c.val;
    render();
  };
  CASES.forEach((c, i) => {
    const b = el(
      "button",
      "chip mvl-chip",
      `${esc(q(c.msg === FOX ? "The quick brown … dog." : c.msg))}, ${esc(q(c.val))}`,
    );
    b.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    b.addEventListener("click", () => load(c));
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
  msg.addEventListener("input", render);
  val.addEventListener("input", render);
  load(CASES[2] ?? { msg: "", val: "" });

  function render() {
    modChips.forEach((c, i) => {
      c.classList.toggle("on", i === mode);
    });
    const m = MODES[mode] ?? BEST;
    const result = verdict(msg.value, val.value, m);
    const official = CASES.find((c) => c.msg === msg.value && c.val === val.value)?.want;
    const want = official ?? verdict(msg.value, val.value, BEST);
    const ok = result === want;
    const cols = columns(msg.value, val.value);

    out.innerHTML = "";
    const wrap = el("div", "mvl-wrap");
    const line = el("div", "result-line");
    line.append(
      el(
        "span",
        `badge ${ok ? "ok" : "no"}`,
        `isValidMessage(${esc(q(msg.value))}, ${esc(q(val.value))}) → ${result}`,
      ),
    );
    if (official !== undefined)
      line.append(
        el(
          "span",
          "mvl-cmp" + (ok ? "" : " split"),
          ok
            ? `matches freeCodeCamp's expected <b>${official}</b>`
            : `freeCodeCamp expects <b>${official}</b> — this rule fails the grader`,
        ),
      );
    else if (!ok) line.append(el("span", "mvl-cmp split", `the solution returns <b>${want}</b>`));
    wrap.append(line);

    const row = el("div", "mvl-cols");
    cols.forEach((c, i) => {
      const counts = fails(c, m);
      const cls =
        c.kind === "ok" ? "ok" : counts ? (c.kind === "bad" ? "bad" : "counts") : "ignored";
      const w = c.word;
      const shown =
        w === undefined
          ? "(no word)"
          : w === ""
            ? "(empty)"
            : `<b>${esc(w.charAt(0))}</b>${esc(w.slice(1))}`;
      const tag =
        c.kind === "ok"
          ? "match"
          : c.kind === "bad"
            ? "mismatch"
            : c.kind === "xword"
              ? counts
                ? "no letter"
                : "ignored"
              : counts
                ? "no word"
                : "ignored";
      row.append(
        el(
          "div",
          "mvl-col " + cls,
          `<span class="mvl-s">#${i + 1}</span><span class="mvl-w">${shown}</span>` +
            `<span class="mvl-l">${c.letter === undefined ? "∅" : esc(c.letter)}</span><span class="mvl-s">${tag}</span>`,
        ),
      );
    });
    if (cols.length === 0) row.append(el("span", "muted", "(nothing to compare)"));
    wrap.append(row);
    wrap.append(
      el(
        "div",
        "muted",
        `Top row: each word with its first character bold. Bottom row: the validator letter in the same position. Dashed amber columns are leftovers this rule ignores.`,
      ),
    );
    wrap.append(el("div", "note", noteFor(msg.value, val.value, mode, cols, ok, result)));
    out.append(wrap);
  }
}

// What the two wrong rules do on this input (modes 1 and 2); null for the solution.
function ruleNote(
  mode: number,
  ok: boolean,
  lengthGap: boolean,
  nWords: number,
  nLetters: number,
): string | null {
  if (mode === 1)
    return !ok
      ? `Walking only the words never looks at the extra validator ${nLetters - nWords === 1 ? "letter" : "letters"}, so <b>${nWords}</b> matching words with <b>${nLetters}</b> letters comes back <b>true</b>. The statement wants one letter <i>per</i> word and no more, so a leftover letter must fail the message.`
      : lengthGap
        ? `More words than letters: the walk runs off the end of the validator, finds no letter for the extra word, and says false. Same answer as the solution, but only because this rule happens to catch the extra <i>word</i>. Click <code class='inl'>"The quick brown … dog.", "TQBFJOTLDT"</code> to see it miss an extra <i>letter</i>.`
        : `The lengths agree, so walking just the words and walking both give the same verdict. The rule only goes wrong when the validator is <b>longer</b> than the message.`;
  if (mode === 2)
    return !ok
      ? `Walking only the letters never looks at the extra ${nWords - nLetters === 1 ? "word" : "words"}, so <b>${nLetters}</b> matching letters with <b>${nWords}</b> words comes back <b>true</b>. Every letter does match its word, which is exactly why it fools the eye: the statement says <i>each</i> word must have a letter.`
      : lengthGap
        ? `More letters than words: the walk reaches a letter with no word, and says false. Same answer as the solution, but only because this rule catches an extra <i>letter</i>. Click <code class='inl'>"Coding challenge are boring.", "cca"</code> to see it miss an extra <i>word</i>.`
        : `The lengths agree, so walking just the letters and walking both give the same verdict. The rule only goes wrong when the message has <b>more words</b> than the validator has letters.`;
  return null;
}

// What did THIS input exercise? Every branch names a different rule.
function noteFor(m: string, v: string, mode: number, cols: Col[], ok: boolean, result: boolean) {
  const nWords = m.split(" ").length;
  const nLetters = Array.from(v).length;
  const lengthGap = nWords !== nLetters;
  const bad = cols.find((c) => c.kind === "bad");
  const rule = ruleNote(mode, ok, lengthGap, nWords, nLetters);
  if (rule) return rule;
  if (lengthGap)
    return `<b>${nWords}</b> word${nWords === 1 ? "" : "s"} against <b>${nLetters}</b> letter${nLetters === 1 ? "" : "s"}: the lengths differ, so the answer is <b>false</b> before a single letter is compared${nWords > nLetters ? ", even though every letter that exists matches its word" : nLetters > nWords ? ", even though every word matches its letter" : ""}. Without this guard, a prefix match would slip through.`;
  if (bad)
    return `The lengths agree (<b>${nWords}</b> each), so the pairs are compared in order, and <b>${esc(q(bad.word ?? ""))}</b> starts with <b>${esc(bad.word?.charAt(0) ?? "")}</b>, not <b>${esc(bad.letter ?? "")}</b>. The loop stops at the first mismatch; the columns after it never matter.`;
  if (result && /[A-Z]/u.test(m + v))
    return `Capitals on either side change nothing: both characters are lowercased before they are compared, so <code class='inl'>"T"</code> matches <code class='inl'>"t"</code>. Punctuation inside a word is invisible too, because only the first character of each word is read.`;
  return `Lengths agree and every word starts with its letter, so the loop runs to the end and the answer is <b>true</b>.`;
}

// ── STEP — the length guard, then one pair per pass ─────────────────────────
const tok = (t: string, html: string) => `<span class="tok" data-t="${t}">${html}</span>`;
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">isValidMessage</span>(${tok("arg", "message, validator")}) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> ${tok("words", "words = message.<span class='fn'>split</span>(<span class='st'>\" \"</span>)")};`,
  },
  {
    ln: 3,
    html: `  <span class="k">if</span> (${tok("len", "words.length !== validator.length")}) <span class="k">return</span> <span class="k">false</span>;`,
  },
  {
    ln: 4,
    html: `  <span class="k">for</span> (<span class="k">let</span> ${tok("i", "i = 0")}; ${tok("loop", "i &lt; words.length")}; i++) {`,
  },
  {
    ln: 5,
    html: `    <span class="k">if</span> (${tok("cmp", "words[i].<span class='fn'>charAt</span>(0).<span class='fn'>toLowerCase</span>() !== validator[i].<span class='fn'>toLowerCase</span>()")}) <span class="k">return</span> <span class="k">false</span>;`,
  },
  { ln: 6, html: `  }` },
  { ln: 7, html: `  <span class="k">return</span> ${tok("ret", "true")};` },
  { ln: 8, html: `}` },
];

// The step-through takes one string: "message | validator".
const parseInput = (s: string): { msg: string; val: string } | null => {
  const at = s.lastIndexOf("|");
  return at < 0 ? null : { msg: s.slice(0, at).trim(), val: s.slice(at + 1).trim() };
};
const encode = (c: { msg: string; val: string }) => `${c.msg} | ${c.val}`;

const badStep = (s: string): DbgStep[] => [
  {
    line: 1,
    note: `<b>"${esc(s.trim())}"</b> is not <code class='inl'>message | validator</code>: type the message, a <code class='inl'>|</code>, then the validation string. Pick a chip.`,
    done: true,
    result: "invalid",
    frames: [{ title: `isValidMessage(${esc(s.trim())})`, vars: {}, changed: [], structs: [] }],
  },
];

function trace(input: string): DbgStep[] {
  const p = parseInput(input);
  if (!p) return badStep(input);
  const { msg, val } = p;
  const words = msg.split(" ");
  const steps: DbgStep[] = [];
  let i: number | null = null;

  const S = (
    line: number,
    note: string,
    x: {
      focus?: string | undefined;
      changed?: string[] | undefined;
      eval?: { expr: string; val: boolean } | undefined;
      done?: boolean | undefined;
      result?: boolean | undefined;
    } = {},
  ) => {
    const vars: Record<string, unknown> = { message: q(msg), validator: q(val) };
    if (line >= 2) vars["words"] = `[${words.map(q).join(", ")}]`; // `const words` is line 2
    if (i !== null) vars["i"] = i; // `let i` is line 4, and the loop owns it
    const structs: DbgStruct[] = [];
    if (line >= 2) structs.push({ label: "words", items: words.map((w) => w || "∅") });
    structs.push({ label: "validator", items: Array.from(val) });
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.result === undefined ? undefined : String(x.result),
      frames: [
        {
          title: `isValidMessage(${q(msg)}, ${q(val)})`,
          vars,
          changed: x.changed ?? [],
          structs,
          ret: x.done ? { value: String(x.result) } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `A message and a validation string come in, a boolean goes out. The rule has two halves: there must be <b>exactly one letter per word</b>, and word <i>i</i> must start with letter <i>i</i>, ignoring case. The loop below checks the second half; the first half is a one-line guard before it, and the official tests need both.`,
    { focus: "arg" },
  );
  S(
    2,
    `Split on a single space, as the statement promises: <b>${words.length}</b> word${words.length === 1 ? "" : "s"}. Only the first character of each will ever be read, so a trailing "." or any punctuation inside a word is invisible.`,
    { focus: "words", changed: ["words"] },
  );
  const lenOk = words.length === Array.from(val).length;
  S(
    3,
    lenOk
      ? `<b>${words.length}</b> words, <b>${val.length}</b> letters: equal, so every word has exactly one letter to answer to. The guard does not return; the pairs get compared.`
      : `<b>${words.length}</b> word${words.length === 1 ? "" : "s"} against <b>${val.length}</b> letter${val.length === 1 ? "" : "s"}: not equal, so <b>return false</b> straight away${words.length > val.length ? `. Note that the first ${val.length} pair${val.length === 1 ? "" : "s"} might all match; that is the trap, since the extra word still has no letter.` : `. Every word might match its letter, but the leftover letter has no word, and the statement wants one per word.`}`,
    {
      focus: "len",
      eval: { expr: `${words.length} !== ${val.length}`, val: !lenOk },
      done: !lenOk,
      result: lenOk ? undefined : false,
    },
  );
  if (!lenOk) return steps;

  i = 0;
  S(4, `Start a counter at <b>i = 0</b>: pair <b>word 1</b> with <b>letter 1</b>.`, {
    focus: "i",
    changed: ["i"],
  });
  for (; i < words.length; i++) {
    const w = words[i] ?? "";
    const l = val.charAt(i);
    const same = w.charAt(0).toLowerCase() === l.toLowerCase();
    S(
      5,
      same
        ? `<b>${esc(q(w))}</b> starts with <b>${esc(w.charAt(0))}</b>, the letter is <b>${esc(l)}</b>${w.charAt(0) === l ? "" : `: different case, but both are lowercased before they are compared`}, so they match. No return; on to the next pair.`
        : `<b>${esc(q(w))}</b> starts with <b>${esc(w.charAt(0).toLowerCase())}</b> but the letter is <b>${esc(l.toLowerCase())}</b>: a mismatch, so <b>return false</b> now. Later pairs would not change the answer, so they are never looked at.`,
      {
        focus: "cmp",
        eval: { expr: `${q(w.charAt(0).toLowerCase())} !== ${q(l.toLowerCase())}`, val: !same },
        done: !same,
        result: same ? undefined : false,
      },
    );
    if (!same) return steps;
    if (i + 1 < words.length)
      S(4, `Next pair: <b>i = ${i + 1}</b>, word ${i + 2} against letter ${i + 2}.`, {
        focus: "loop",
        changed: ["i"],
        eval: { expr: `${i + 1} < ${words.length}`, val: true },
      });
  }
  S(
    4,
    `<b>i = ${words.length}</b> is not less than <b>${words.length}</b>, so the loop is finished: every pair matched.`,
    { focus: "loop", eval: { expr: `${words.length} < ${words.length}`, val: false } },
  );
  i = null;
  S(
    7,
    `<b>Return true.</b> The lengths were equal and no pair disagreed. The loop only ever returns early on a failure, so reaching the end <i>is</i> the proof.`,
    { focus: "ret", done: true, result: true },
  );
  return steps;
}

export default {
  n: 106,
  id: "message-validator",
  title: "Message Validator",
  dates: ["2025-11-24"],
  statement: `Given a message string and a validation string, determine if the message is valid. A message is valid if <b>each word in the message starts with the corresponding letter in the validation string, in order</b>. Letters are case-insensitive, and words in the message are separated by single spaces. <span class="rule">Example: <code class="inl">isValidMessage("hello world", "hw")</code> → <code class="inl">true</code>, but <code class="inl">isValidMessage("Coding challenge are boring.", "cca")</code> → <code class="inl">false</code>: the three letters all match, yet there are four words.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(n) — one pass, stops at the first mismatch",
      approach: `Split the message into words, then check two things in order: the word count equals the validator's length, and word <i>i</i> starts with letter <i>i</i> (both lowercased). The length guard is not optional: <b>"Coding challenge are boring."</b> with <b>"cca"</b> matches all three letters and still has to be false, and <b>"…lazy dog."</b> with <b>"TQBFJOTLDT"</b> has a letter with no word. The rule toggle shows it: <b>walk the words only</b> passes the first and fails the second, <b>walk the letters only</b> does the reverse, and each fails exactly one official case. Cases 1 to 5 are freeCodeCamp's; <b>"apple banana cherry", "abd"</b> is ours, rejected by a letter mismatch after two good pairs. Edit either field to try your own.`,
      code: `// Exactly one letter per word, and word i must start with letter i (case-insensitive).
function isValidMessage(message: string, validator: string): boolean {
  const words = message.split(" ");
  if (words.length !== validator.length) return false; // a leftover word or letter fails
  for (let i = 0; i < words.length; i++) {
    const first = (words[i] ?? "").charAt(0).toLowerCase();
    if (first !== validator.charAt(i).toLowerCase()) return false;
  }
  return true;
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `The guard and the loop, one pair per pass. Type <code class='inl'>message | validator</code>, or pick a chip. <b>Coding challenge are boring. | cca</b> (official 3) stops on line 3 with the first three pairs never compared, and the <b>…dog. | TQBFJOTLDT</b> case (official 5) stops there too, one letter over; <b>hello world | hw</b> and the nine-word <b>TQBFJOTLD</b> case run the loop to the end and return true. <b>apple banana cherry | abd</b> is ours and is the only one that fails inside the loop, on line 5, at the third pair. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            type: "text",
            label: "message | validator =",
            value: encode(CASES[0] ?? { msg: "", val: "" }),
            presets: CASES.map(encode),
            hint: "separate with |",
          },
        }),
    },
  ],
} satisfies Challenge;
