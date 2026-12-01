// #102 · Longest Word — #50's running maximum, but every non-letter is stripped.
// This is the second challenge called "Longest Word" (the first is #50, id "longestword"), and it is the same
// loop with one rule changed. #50 said "ignore periods", so its fix was replaceAll("."); here only letters
// (a-z, either case) count toward the length and the word comes back "with punctuation removed", so the fix
// is replace(/[^a-z]/gi, ""). Everything else carries over: split on a single space, strip BEFORE reading
// .length, and a strict > so a tie leaves the earlier word in front.
// What the wider strip changes, official case by official case:
//   "A tie? No way!"           #50's rule keeps the "?" and "!", so "tie?" and "way!" both measure 4, the tie
//                              goes to "tie?", and the answer still has its "?" on it: "tie?" instead of "tie".
//   "Wouldn't you like ..."    an apostrophe is not a period, so #50's rule returns "Wouldn't" where the
//                              grader wants "Wouldnt".
//   "... commas, ellipses ..." commas and "!" are punctuation that #50 never had to think about.
//   "Do Try This At Home."     the one tie case: "This" and "Home" are both 4, and ">=" would return "Home".
// So the #50 rule fails 2 of the 6 official tests and ">=" fails 2 (the tie in cases 3 and 5); the demo's rule
// toggle shows both. Case 7 ("a-b-c-d xyz") and case 8 ("?!... ,,,") are ours: a hyphen is punctuation too,
// so the winner is "abcd" with its three hyphens gone, and a token of pure punctuation strips to "" and can
// never win. Digits and accented letters are outside the statement ("a-z"); this solution drops them too.
// ONE approach, deliberately. Sorting by length and taking the head, or a reduce, is the same
// running-maximum scan respelled, and the sort is more work for one answer (CONTRIBUTING Tier 3 §1).
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep, DbgStruct } from "./lib/shared.js";

// The 6 official freeCodeCamp cases in the grader's order, then two of ours.
//   1 "The quick red fox"                    quick      a plain winner, no punctuation
//   2 "Hello coding challenge."              challenge  a trailing period comes off
//   3 "Do Try This At Home."                 This       This and Home tie at 4: the first stays
//   4 "This sentence... has commas, ..."     exclamation  ellipsis, commas and "!" all stripped
//   5 "A tie? No way!"                       tie        "tie?" and "way!" would tie at 4 if "?" and "!" counted
//   6 "Wouldn't you like to know."           Wouldnt    the apostrophe goes too
//   7 "a-b-c-d xyz"                          abcd       ours: hyphens are punctuation, and the strip joins the letters
//   8 "?!... ,,,"                            ""         ours: nothing survives, so the answer is the empty string
const OFFICIAL = [
  "The quick red fox",
  "Hello coding challenge.",
  "Do Try This At Home.",
  "This sentence... has commas, ellipses, and an exclamation point!",
  "A tie? No way!",
  "Wouldn't you like to know.",
];
const CASES = [...OFFICIAL, "a-b-c-d xyz", "?!... ,,,"];

// The grader's own answers, so the demo can show a verdict. Only the official six have one.
const EXPECTED: Record<string, string> = {
  "The quick red fox": "quick",
  "Hello coding challenge.": "challenge",
  "Do Try This At Home.": "This",
  "This sentence... has commas, ellipses, and an exclamation point!": "exclamation",
  "A tie? No way!": "tie",
  "Wouldn't you like to know.": "Wouldnt",
};

const words = (s: string) => s.split(" ");
const letters = (w: string) => w.replaceAll(/[^a-z]/giu, "");

// Three rules for choosing the winner. `clean` is what is stripped before measuring (and returned),
// `strict` whether a tie displaces the leader. Only the first is correct.
const BEST = { label: "letters only, strict >", clean: letters, strict: true };
const MODES = [
  BEST,
  { label: "periods only (#50's rule)", clean: (w: string) => w.replaceAll(".", ""), strict: true },
  { label: "ties: last wins (>=)", clean: letters, strict: false },
];

// The running-maximum scan under a given rule: the winning index, and every other word that
// reached the same length (the ties the rule had to break).
function pick(ws: string[], m: (typeof MODES)[number]) {
  let win = 0,
    best = -1;
  ws.forEach((w, i) => {
    const l = m.clean(w).length;
    if (m.strict ? l > best : l >= best) {
      best = l;
      win = i;
    }
  });
  return {
    win,
    best,
    tied: ws.map((_, i) => i).filter((i) => i !== win && m.clean(ws[i] ?? "").length === best),
  };
}
const solve = (s: string) => {
  const ws = words(s);
  return letters(ws[pick(ws, BEST).win] ?? "");
};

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
    .lw2-wrap { display:flex; flex-direction:column; gap:11px; }
    .lw2-chip { white-space:pre; }
    .lw2-rows { display:flex; flex-direction:column; gap:5px; }
    .lw2-row { display:grid; grid-template-columns:minmax(0,190px) minmax(0,1fr) 30px 64px; align-items:center; gap:10px; padding:5px 10px; border:1px solid var(--border); border-radius:9px; background:var(--panel-2); }
    .lw2-row.win { border-color:var(--good); background:color-mix(in srgb, var(--good) 10%, transparent); }
    .lw2-row.tie { border-color:var(--warn); border-style:dashed; }
    .lw2-w { font:700 13px var(--mono); overflow:hidden; text-overflow:ellipsis; white-space:pre; }
    .lw2-x { color:var(--danger); text-decoration:line-through; opacity:.8; }
    .lw2-x.kept { color:var(--warn); text-decoration:none; opacity:1; }
    .lw2-bar { height:12px; border-radius:6px; background:var(--panel); overflow:hidden; }
    .lw2-bar i { display:block; height:100%; background:var(--accent); }
    .lw2-row.win .lw2-bar i { background:var(--good); }
    .lw2-n { font:700 13px var(--mono); text-align:right; }
    .lw2-tag { font:700 10px var(--mono); letter-spacing:.06em; text-transform:uppercase; color:var(--muted); }
    .lw2-row.win .lw2-tag { color:var(--good); }
    .lw2-row.tie .lw2-tag { color:var(--warn); }
    .lw2-cmp { font:12px var(--sans); color:var(--muted); padding:5px 10px; border:1px dashed var(--border); border-radius:8px; }
    .lw2-cmp b { font-family:var(--mono); color:var(--text); }
    .lw2-cmp.split { color:var(--danger); border-color:var(--danger); border-style:solid; background:color-mix(in srgb, var(--danger) 10%, transparent); }
    .lw2-cmp.split b { color:var(--danger); }
    @media (max-width:640px) { .lw2-row { grid-template-columns:minmax(0,1fr) 30px; } .lw2-bar, .lw2-tag { display:none; } }
  `,
    ),
  );
}

// One token with every non-letter marked: struck through when this rule strips it, amber
// when this rule (wrongly) leaves it in the word and counts it.
const tokenHtml = (w: string, m: (typeof MODES)[number]) => {
  const gone = new Set(Array.from(w).flatMap((c, i) => (m.clean(c) === "" ? [i] : [])));
  return w
    ? Array.from(w)
        .map((c, i) =>
          /[a-z]/iu.test(c)
            ? esc(c)
            : `<span class="lw2-x${gone.has(i) ? "" : " kept"}">${esc(c)}</span>`,
        )
        .join("")
    : `<span class="lw2-tag">∅</span>`;
};

function mount(host: HTMLElement) {
  ensureStyle();
  let mode = 0;

  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "text";
  inp.value = OFFICIAL[4] ?? "";
  inp.style.width = "340px";
  ctl.append(el("span", "ctl-label", "sentence ="), inp);

  // Chips come off CASES, so a case added there can never go unreachable here.
  const pre = el("div", "controls");
  CASES.forEach((v, i) => {
    const c = el("button", "chip lw2-chip", `"${esc(v)}"`);
    c.title = i < OFFICIAL.length ? "official freeCodeCamp case" : "ours";
    c.addEventListener("click", () => {
      inp.value = v;
      render();
    });
    pre.append(c);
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
    const ws = words(raw);
    const m = MODES[mode] ?? BEST;
    const { win, tied } = pick(ws, m);
    const result = m.clean(ws[win] ?? "");
    const want = EXPECTED[raw] ?? solve(raw);
    const ok = result === want;

    out.innerHTML = "";
    const wrap = el("div", "lw2-wrap");

    const line = el("div", "result-line");
    line.append(
      el("span", `badge ${ok ? "ok" : "no"}`, `longestWord(${esc(q(raw))}) → ${esc(q(result))}`),
    );
    if (EXPECTED[raw] !== undefined)
      line.append(
        el(
          "span",
          "lw2-cmp" + (ok ? "" : " split"),
          ok
            ? `matches freeCodeCamp's expected <b>${esc(q(want))}</b>`
            : `freeCodeCamp expects <b>${esc(q(want))}</b> — this rule fails the grader`,
        ),
      );
    else if (!ok)
      line.append(el("span", "lw2-cmp split", `the correct rule returns <b>${esc(q(want))}</b>`));
    wrap.append(line);

    const top = Math.max(1, ...ws.map((w) => m.clean(w).length));
    const rows = el("div", "lw2-rows");
    ws.forEach((w, i) => {
      const n = m.clean(w).length;
      const cls = i === win ? " win" : tied.includes(i) ? " tie" : "";
      rows.append(
        el(
          "div",
          "lw2-row" + cls,
          `<span class="lw2-w">${tokenHtml(w, m)}</span>` +
            `<span class="lw2-bar"><i style="width:${(n / top) * 100}%"></i></span>` +
            `<span class="lw2-n">${n}</span>` +
            `<span class="lw2-tag">${i === win ? "winner" : tied.includes(i) ? (m.strict ? "tie · loses" : "tie · lost") : ""}</span>`,
        ),
      );
    });
    wrap.append(rows);

    wrap.append(
      el(
        "div",
        "muted",
        mode === 1
          ? `Struck-through periods are stripped; amber characters are punctuation this rule leaves in the word and counts.`
          : `Struck-through characters are stripped before the length is read; only letters are counted.`,
      ),
    );
    wrap.append(el("div", "note", noteFor(raw, ws, mode, result, tied.length, want)));
    out.append(wrap);
  }
}

// What did THIS input exercise? Every branch names a different rule.
function noteFor(
  raw: string,
  ws: string[],
  mode: number,
  result: string,
  ties: number,
  want: string,
) {
  const right = result === want;
  if (mode === 1)
    return right
      ? `Stripping only periods gives the right answer <b>here</b>, because this sentence has no punctuation other than periods in the way. That is the #50 rule, and it is why #50 could get away with <code class='inl'>replaceAll(".", "")</code>. Click <code class='inl'>"A tie? No way!"</code> or <code class='inl'>"Wouldn't you like to know."</code> to see it stop being enough.`
      : `The #50 rule leaves <b>${esc(q(result))}</b> where the statement wants <b>${esc(q(want))}</b>: a "?", "!", "," or "'" is still in the word, so it is counted in the length <i>and</i> returned. Here, "only letters count" and "punctuation removed" both mean the strip has to cover every non-letter, not just ".".`;
  if (mode === 2)
    return ties && !right
      ? `Two words reach the same length, and <code class='inl'>&gt;=</code> lets the <b>later</b> one replace the leader, so it returns <b>${esc(q(result))}</b> where the statement says "the first one that appears" (<b>${esc(q(want))}</b>). A strict <code class='inl'>&gt;</code> is the whole tie rule.`
      : `No tie decides this one, so <code class='inl'>&gt;=</code> and <code class='inl'>&gt;</code> make the same choices. A tie-break is invisible until two words tie: click <code class='inl'>"Do Try This At Home."</code>.`;
  if (!result)
    return `Every token is pure punctuation, so each strips to the empty string and none is ever strictly longer than the empty start. The answer is <code class='inl'>""</code>. The statement never asks for this and the grader never sends it; it falls out of the loop for free.`;
  if (ties)
    return `<b>${ties + 1}</b> words tie for the longest at <b>${result.length}</b> letters, and the statement says to return the first. A strict <code class='inl'>&gt;</code> never replaces the leader with an equal, so the earlier word stays. Flip the rule to <b>ties: last wins</b> and watch the winner jump.`;
  if (/-/u.test(raw) && /[a-z]-[a-z]/iu.test(raw))
    return `A hyphen is punctuation, so it comes out like the rest: <b>${esc(q(ws.find((w) => letters(w) === result) ?? ""))}</b> measures <b>${result.length}</b> letters and is returned as <b>${esc(q(result))}</b>. The letters on either side are joined. The #50 rule would keep the hyphens and return the token as typed.`;
  if (/[^a-z\s]/iu.test(raw) && raw.includes("'"))
    return `The apostrophe is not a letter, so it is not counted and not returned: <b>${esc(q(ws.find((w) => letters(w) === result) ?? ""))}</b> becomes <b>${esc(q(result))}</b>, and it still wins at ${result.length} letters. #50 only stripped periods, so this is a change from there.`;
  if (/[^a-z\s]/iu.test(raw))
    return `Punctuation is stripped before any length is read, so <b>${esc(q(result))}</b> wins at <b>${result.length}</b> letters and comes back without its punctuation. Which punctuation does not matter: the pattern <code class='inl'>[^a-z]</code> drops anything that is not a letter.`;
  return `No punctuation and no ties: the loop just keeps whichever word is longest so far, and <b>${esc(q(result))}</b> is left standing. The rules this problem adds on top of #50 sit idle on this input. Try one of the other cases.`;
}

// ── STEP — the running maximum, one word per pass ───────────────────────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">longestWord</span>(<span class="tok" data-t="arg">sentence</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">let</span> <span class="tok" data-t="best">best = <span class="st">""</span></span>;`,
  },
  {
    ln: 3,
    html: `  <span class="k">for</span> (<span class="k">const</span> <span class="tok" data-t="raw">raw</span> <span class="k">of</span> sentence.<span class="fn">split</span>(<span class="st">" "</span>)) {`,
  },
  {
    ln: 4,
    html: `    <span class="k">const</span> <span class="tok" data-t="word">word = raw.<span class="fn">replace</span>(<span class="st">/[^a-z]/gi</span>, <span class="st">""</span>)</span>;`,
  },
  {
    ln: 5,
    html: `    <span class="k">if</span> (<span class="tok" data-t="cmp">word.length &gt; best.length</span>) <span class="tok" data-t="set">best = word</span>;`,
  },
  { ln: 6, html: `  }` },
  { ln: 7, html: `  <span class="k">return</span> <span class="tok" data-t="ret">best</span>;` },
  { ln: 8, html: `}` },
];

function trace(sentence: string) {
  const parts = words(sentence);
  const steps: DbgStep[] = [];
  let best = "",
    raw: string | null = null,
    word = "";

  const S = (
    line: number,
    note: string,
    x: {
      focus?: string | undefined;
      changed?: string[] | undefined;
      eval?: { expr: string; val: boolean } | undefined;
      done?: boolean | undefined;
      result?: string | undefined;
      ret?: { value: string } | undefined;
    } = {},
  ) => {
    const vars: Record<string, unknown> = { sentence: q(sentence) };
    if (line >= 2) vars["best"] = q(best); // `let best` is line 2
    if (raw !== null) vars["raw"] = q(raw); // only while the loop body is running
    if (raw !== null && line >= 4) vars["word"] = q(word); // `const word` is line 4
    const structs: DbgStruct[] = [];
    if (line >= 3) structs.push({ label: "words", items: parts.map((p) => p || "∅") });
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.result,
      frames: [
        {
          title: `longestWord(${q(sentence)})`,
          vars,
          changed: x.changed ?? [],
          structs,
          ret: x.ret,
        },
      ],
    });
  };

  S(
    1,
    `A sentence in, one word out, so something has to be remembered while the words go by: the best so far. This is the running maximum from #50, one pass, nothing sorted. What changed is the cleaning: here <b>only letters</b> count toward a word's length, and the word comes back <b>with its punctuation removed</b>, so line 4 strips every non-letter, not just periods.`,
    { focus: "arg" },
  );

  S(
    2,
    `<code class='inl'>best</code> starts as the empty string, length <b>0</b>. Every word with at least one letter beats it. A word of pure punctuation strips to length 0, never beats it, and the function can return <code class='inl'>""</code> instead of throwing.`,
    { focus: "best", changed: ["best"] },
  );

  parts.forEach((p, i) => {
    raw = p;
    word = "";
    S(
      3,
      `Word <b>${i + 1}</b> of ${parts.length}: <b>${esc(q(p))}</b>. The split is on a single space, as the statement promises. Any punctuation is still attached, and measuring now would count it.`,
      { focus: "raw", changed: ["raw"] },
    );

    word = letters(p);
    const dropped = p.length - word.length;
    S(
      4,
      `${dropped ? `Removed <b>${dropped}</b> non-letter${dropped === 1 ? "" : "s"}: <b>${esc(q(p))}</b> becomes <b>${esc(q(word))}</b>, ${p.length} characters down to ${word.length}. The pattern <code class='inl'>[^a-z]</code> with the <code class='inl'>i</code> flag drops anything that is not a letter, so commas, "?", "!" and apostrophes go as well as periods. ` : `Nothing to remove here, so the word is unchanged. `}This runs <b>before</b> the length is read, and the stripped word is also the one that gets returned.`,
      { focus: "word", changed: ["word"] },
    );

    const longer = word.length > best.length,
      tie = word.length === best.length && i > 0 && best !== "";
    const prev = best;
    if (longer) best = word;
    S(
      5,
      longer
        ? `<b>${word.length}</b> &gt; <b>${prev.length}</b>, so <b>${esc(q(word))}</b> becomes the best so far. Only a strictly longer word takes the lead.`
        : tie
          ? `<b>${word.length}</b> is <i>not</i> &gt; <b>${best.length}</b>: it ties <b>${esc(q(best))}</b>, and the statement says the <b>first</b> one wins. A strict <code class='inl'>&gt;</code> lets the tie fall through; <code class='inl'>&gt;=</code> would hand the lead to ${esc(q(word))}.`
          : `<b>${word.length}</b> is not &gt; <b>${best.length}</b>, so <b>${esc(q(best))}</b> keeps the lead.`,
      {
        focus: longer ? "set" : "cmp",
        changed: longer ? ["best"] : [],
        eval: { expr: `${q(word)}.length > ${q(prev)}.length`, val: longer },
      },
    );
  });
  raw = null;

  S(
    7,
    `<b>Return ${esc(q(best))}.</b> One pass: the answer is whichever word was strictly longest at some point and never beaten, which, because a tie never replaces it, is also the earliest of the longest. The strict comparison on line 5 is the tie-break.`,
    { focus: "ret", done: true, result: q(best), ret: { value: q(best) } },
  );

  return steps;
}

export default {
  n: 102,
  id: "longest-word-2",
  title: "Longest Word",
  dates: ["2025-11-20"],
  statement: `Given a sentence string, return the <b>longest word</b> in the sentence. Words are separated by a single space. <b>Only letters</b> (<code class="inl">a-z</code>, case-insensitive) count toward a word's length. If several words have the same length, return the <b>first</b> one that appears. Return the word as it appears in the string, <b>with punctuation removed</b>. <span class="rule">Example: <code class="inl">longestWord("Wouldn't you like to know.")</code> → <code class="inl">"Wouldnt"</code>. This is the second challenge named "Longest Word": #50 only ignored periods; here every non-letter is stripped.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(n) — one pass",
      approach: `The running maximum from #50, with one rule changed: strip <b>every</b> non-letter, not just periods. Walk the words once, strip each with <code class='inl'>replace(/[^a-z]/gi, "")</code>, and replace the leader only when a word is strictly longer, so a tie keeps the earlier one. Two of the six official cases fail the #50 rule. <b>"A tie? No way!"</b> keeps the "?" and "!", so <b>tie?</b> and <b>way!</b> both measure 4 and the answer comes back as <b>tie?</b>. <b>"Wouldn't you like to know."</b> returns <b>Wouldn't</b>, because an apostrophe is not a period. Another two fail a <code class='inl'>&gt;=</code>, which hands the tie to the later word: <b>"Do Try This At Home."</b> returns <b>Home</b> instead of <b>This</b>. Use the rule toggle to see all three pick differently on identical input. Cases 7 and 8 are ours: a hyphenated token strips to <b>abcd</b>, and pure punctuation strips to <code class='inl'>""</code>. 1 to 6 are freeCodeCamp's.`,
      code: `// One pass, keeping the longest word seen so far. Only letters count, so every
// non-letter is stripped BEFORE the length is read, and the stripped word is what
// gets returned. The comparison is a strict > so a tie never replaces the earlier word.
function longestWord(sentence: string): string {
  let best = "";
  for (const raw of sentence.split(" ")) {
    const word = raw.replace(/[^a-z]/gi, ""); // every non-letter, before measuring
    if (word.length > best.length) best = word; // strict >: the first of a tie stays
  }
  return best;
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `The running maximum unrolled, one word per pass, with the strip and the comparison on separate lines. Start on <b>"A tie? No way!"</b> (official 5): line 4 strips <b>tie?</b> to <b>tie</b> and <b>way!</b> to <b>way</b>, and line 5 sees <b>way</b> tie <b>tie</b> at 3 and leave the leader alone. <b>"Wouldn't you like to know."</b> shows the apostrophe come out on line 4. <b>"Do Try This At Home."</b> is the tie between <b>This</b> and <b>Home</b>. <b>"a-b-c-d xyz"</b> and <b>"?!... ,,,"</b> are ours. Type any sentence. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            type: "text",
            label: "sentence =",
            value: OFFICIAL[4] ?? "",
            presets: CASES,
            hint: "any sentence",
          },
        }),
    },
  ],
} satisfies Challenge;
