// #110 · Word Guesser — score the exact hits first, then hand the leftovers out: two passes.
// A Wordle score has to give each secret letter to at most one guess letter, and exact matches get first claim.
// A single left-to-right pass cannot honour that: a guess letter early on can take a secret letter as a "1"
// before a later exact hit on that same letter gets to claim it. So pass 1 marks every "2" and tallies the
// secret letters that are still free; pass 2 gives a "1" to each remaining guess letter only while the tally lasts.
// ONE approach, deliberately. The only other shape is the single pass above, and it is wrong: it fails the
// official JAVASCRIPT / TYPESCRIPT case (1010222222 instead of 0000222222), so it is a bug, not an approach
// (CONTRIBUTING Tier 3 §1). The demo's rule toggle shows it failing, on that case and on two cases that are ours.
// Of the six official cases only JAVASCRIPT/TYPESCRIPT catches the one-pass bug, and APPLE/POPPA, the statement's
// example, does not: POPPA's early "1" takes a P that the later exact P never needed. CRANE/EAGLE and BANAL/AAAAA are
// ours, built so the bug and the "at most as many times as the secret has it" cap show on a short word.
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

// The 6 official freeCodeCamp cases in the grader's order, then two of ours.
//   1 APPLE / POPPA          10201       the statement's example: two P's in the secret, three in the guess
//   2 REACT / TRACE          11221       every letter is in the word; only A and C sit in place
//   3 DEBUGS / PYTHON        000000      nothing shared, so no digit above 0
//   4 JAVASCRIPT / TYPESCRIPT 0000222222 six exact hits; the guess's early T, Y, P are NOT hits, because the
//                                         secret's matching letters are all spoken for by the exact run
//   5 ORANGE / ROUNDS        110200      O and R swapped, N exact, D and S absent
//   6 WIRELESS / ETHERNET    10021000    three E's in the guess, two in the secret: one E scores 0
//   7 CRANE / EAGLE          01002       ours: the first E is not exact, the last E is, and the secret has one E
//   8 BANAL / AAAAA          02020       ours: five A's guessed against two in the secret, so three score 0
const CASES: [string, string][] = [
  ["APPLE", "POPPA"],
  ["REACT", "TRACE"],
  ["DEBUGS", "PYTHON"],
  ["JAVASCRIPT", "TYPESCRIPT"],
  ["ORANGE", "ROUNDS"],
  ["WIRELESS", "ETHERNET"],
  ["CRANE", "EAGLE"],
  ["BANAL", "AAAAA"],
];
const OFFICIAL = 6; // CASES[0..5] are freeCodeCamp's; the rest are ours.
const EXPECTED = ["10201", "11221", "000000", "0000222222", "110200", "10021000"];

const keyOf = (w: string, g: string) => `${w}|${g}`;
const WANT = new Map(CASES.slice(0, OFFICIAL).map(([w, g], i) => [keyOf(w, g), EXPECTED[i] ?? ""]));
const q = (s: string) => JSON.stringify(s);

// Two input words, uppercase letters only, same length; anything else is null.
function parse(input: string): [string, string] | null {
  const parts = input
    .toUpperCase()
    .split(/[\s,/|]+/u)
    .filter((x) => x !== "");
  const [w, g] = parts;
  if (parts.length !== 2 || w === undefined || g === undefined) return null;
  if (!/^[A-Z]+$/u.test(w) || !/^[A-Z]+$/u.test(g) || w.length !== g.length) return null;
  return [w, g];
}

// The solution, instrumented only enough to draw it: the score per guess letter and what happened to each
// secret letter ("exact" = taken by a 2 in pass 1, "part" = taken by a 1 in pass 2 (and by which guess index),
// "free" = never used).
type Use = { kind: "exact" | "part" | "free"; by: number };
function twoPass(word: string, guess: string) {
  const res = Array.from(guess, () => "0");
  const use: Use[] = Array.from(word, () => ({ kind: "free", by: -1 }));
  for (let i = 0; i < word.length; i++)
    if (guess[i] === word[i]) {
      res[i] = "2";
      use[i] = { kind: "exact", by: i };
    }
  for (let i = 0; i < guess.length; i++) {
    if (res[i] === "2") continue;
    const j = use.findIndex((u, k) => u.kind === "free" && word[k] === guess[i]);
    if (j >= 0) {
      res[i] = "1";
      use[j] = { kind: "part", by: i };
    }
  }
  return { out: res.join(""), use };
}

// The tempting single pass: one tally of the whole secret, spent left to right. Wrong, and kept only so the
// demo can show it failing.
function onePass(word: string, guess: string) {
  const pool = new Map<string, number>();
  for (const c of word) pool.set(c, (pool.get(c) ?? 0) + 1);
  let out = "";
  for (let i = 0; i < guess.length; i++) {
    const c = guess[i] ?? "";
    const left = pool.get(c) ?? 0;
    if (c === word[i]) out += "2";
    else if (left > 0) out += "1";
    else out += "0";
    if (c === word[i] || left > 0) pool.set(c, left - 1);
  }
  return out;
}

const MODES = [
  { label: "two passes: exact first", good: true },
  { label: "one pass (the bug)", good: false },
];

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .wg-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .wg-lane { display:flex; align-items:flex-start; gap:12px; }
    .wg-lbl { width:58px; padding-top:9px; font:700 10px var(--mono); letter-spacing:.06em; text-transform:uppercase; color:var(--muted); }
    .wg-tiles { display:flex; gap:5px; flex-wrap:wrap; }
    .wg-t { width:38px; padding:6px 0 4px; display:flex; flex-direction:column; align-items:center; gap:2px; border-radius:8px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); }
    .wg-t b { font:700 17px var(--mono); color:var(--text); }
    .wg-t i { font:700 10px var(--mono); font-style:normal; min-height:12px; }
    .wg-t.s2 { background:var(--good); border-color:var(--good); }
    .wg-t.s2 b, .wg-t.s2 i { color:var(--bg); }
    .wg-t.s1 { background:var(--warn); border-color:var(--warn); }
    .wg-t.s1 b, .wg-t.s1 i { color:var(--bg); }
    .wg-t.s0 { opacity:.75; }
    .wg-t.u-exact { border-color:var(--good); }
    .wg-t.u-part { border-color:var(--warn); }
    .wg-t.u-exact i { color:var(--good); }
    .wg-t.u-part i { color:var(--warn); }
    .wg-t.bad { outline:2px solid var(--danger); outline-offset:1px; }
    .wg-cmp { font:12px var(--sans); color:var(--muted); padding:5px 10px; border:1px dashed var(--border); border-radius:8px; }
    .wg-cmp b { font-family:var(--mono); color:var(--text); }
    .wg-cmp.split { color:var(--danger); border-color:var(--danger); border-style:solid; background:color-mix(in srgb, var(--danger) 10%, transparent); }
    .wg-cmp.split b { color:var(--danger); }
    .wg-chip { white-space:pre; }
  `,
    ),
  );
}

function mount(host: HTMLElement) {
  ensureStyle();
  let mode = 0;

  const ctl = el("div", "controls");
  const wIn = el("input");
  wIn.type = "text";
  wIn.value = CASES[0]?.[0] ?? "";
  wIn.style.width = "130px";
  const gIn = el("input");
  gIn.type = "text";
  gIn.value = CASES[0]?.[1] ?? "";
  gIn.style.width = "130px";
  ctl.append(el("span", "ctl-label", "secret ="), wIn, el("span", "ctl-label", "guess ="), gIn);

  // Chips come off CASES, so a case added there can never go unreachable here.
  const pre = el("div", "controls");
  CASES.forEach(([w, g], i) => {
    const c = el("button", "chip wg-chip", `${w} / ${g}`);
    c.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    c.addEventListener("click", () => {
      wIn.value = w;
      gIn.value = g;
      render();
    });
    pre.append(c);
  });

  const mod = el("div", "controls");
  mod.append(el("span", "ctl-label", "rule"));
  const modChips = MODES.map((m, i) => {
    const c = el("button", "chip" + (m.good ? " good" : " bad"), m.label);
    c.addEventListener("click", () => {
      mode = i;
      render();
    });
    mod.append(c);
    return c;
  });

  const out = el("div");
  host.append(ctl, pre, mod, out);
  wIn.addEventListener("input", render);
  gIn.addEventListener("input", render);
  render();

  function render() {
    modChips.forEach((c, i) => {
      c.classList.toggle("on", i === mode);
    });
    out.innerHTML = "";
    const p = parse(`${wIn.value} ${gIn.value}`);
    if (!p) {
      out.append(
        el(
          "div",
          "note",
          "Type a secret and a guess: letters only, the same length. They are upper-cased for you.",
        ),
      );
      return;
    }
    const [word, guess] = p;
    const right = twoPass(word, guess);
    const result = mode === 0 ? right.out : onePass(word, guess);
    const official = WANT.get(keyOf(word, guess));
    const want = official ?? right.out;
    const ok = result === want;

    const wrap = el("div", "wg-wrap");
    const line = el("div", "result-line");
    line.append(
      el(
        "span",
        `badge ${ok ? "ok" : "no"}`,
        `compare(${esc(q(word))}, ${esc(q(guess))}) → ${esc(q(result))}`,
      ),
    );
    if (official !== undefined)
      line.append(
        el(
          "span",
          "wg-cmp" + (ok ? "" : " split"),
          ok
            ? `matches freeCodeCamp's expected <b>${esc(q(official))}</b>`
            : `freeCodeCamp expects <b>${esc(q(official))}</b>: this rule fails the grader`,
        ),
      );
    else if (!ok)
      line.append(el("span", "wg-cmp split", `the two-pass rule returns <b>${esc(q(want))}</b>`));
    wrap.append(line);

    // Secret lane: which secret letters were taken by an exact hit, by a partial, or left free (two-pass only).
    const sec = el("div", "wg-tiles");
    Array.from(word).forEach((c, j) => {
      const u = right.use[j] ?? { kind: "free", by: -1 };
      const cls = mode === 0 ? ` u-${u.kind}` : "";
      const tag =
        mode !== 0
          ? ""
          : u.kind === "exact"
            ? "= " + (u.by + 1)
            : u.kind === "part"
              ? "→ " + (u.by + 1)
              : "free";
      sec.append(el("div", `wg-t${cls}`, `<b>${esc(c)}</b><i>${tag}</i>`));
    });
    const gu = el("div", "wg-tiles");
    Array.from(guess).forEach((c, i) => {
      const d = result[i] ?? "0";
      const wrong = d !== (right.out[i] ?? "");
      gu.append(el("div", `wg-t s${d}${wrong ? " bad" : ""}`, `<b>${esc(c)}</b><i>${d}</i>`));
    });
    const l1 = el("div", "wg-lane");
    l1.append(el("div", "wg-lbl", "secret"), sec);
    const l2 = el("div", "wg-lane");
    l2.append(el("div", "wg-lbl", "guess"), gu);
    wrap.append(l1, l2);

    wrap.append(
      el(
        "div",
        "muted",
        mode === 0
          ? `Under a secret letter: <b>= n</b> means guess letter n hit it exactly, <b>→ n</b> means guess letter n was given it as a 1, <b>free</b> means nothing used it.`
          : `Red outlines mark digits that differ from the two-pass answer. The pool here is the whole secret, spent left to right, so an early "1" can eat a letter a later exact hit needed.`,
      ),
    );
    wrap.append(el("div", "note", noteFor(word, guess, mode, result, right.out)));
    out.append(wrap);
  }
}

// What did THIS input exercise? Every branch names a different rule.
function noteFor(word: string, guess: string, mode: number, result: string, right: string) {
  if (mode === 1)
    return result === right
      ? `The one-pass rule happens to agree here: no early guess letter takes a secret letter that a later exact hit needed. It is wrong on <b>JAVASCRIPT / TYPESCRIPT</b> (the one official case that catches it), <b>CRANE / EAGLE</b> and <b>BANAL / AAAAA</b>. Click one.`
      : `The one-pass rule returns <b>${esc(q(result))}</b> where the correct score is <b>${esc(q(right))}</b>. Each red tile is a guess letter that grabbed a secret letter as a "1" before a later exact hit on that letter could claim it, so the exact hit had nothing left to claim and the score is wrong. The statement says exact matches are assigned <b>first</b>; a single pass cannot do that.`;
  if (right === "2".repeat(word.length))
    return `Every letter is in place, so pass 1 marks all of them <b>2</b> and nothing is left for pass 2. The score is all 2's.`;
  if (!/[12]/u.test(right))
    return `No guess letter appears in the secret, so pass 1 finds no exact hit, the tally holds letters the guess never asks for, and pass 2 gives every guess letter a <b>0</b>.`;
  const have = new Map<string, number>();
  for (const c of word) have.set(c, (have.get(c) ?? 0) + 1);
  const capped = [...new Set(guess)].filter((c) => {
    const inGuess = Array.from(guess).filter((x) => x === c).length;
    return inGuess > (have.get(c) ?? 0) && (have.get(c) ?? 0) > 0;
  });
  if (capped.length > 0)
    return `<b>${esc(capped.join(", "))}</b> ${capped.length === 1 ? "is" : "are"} guessed more times than the secret holds ${capped.length === 1 ? "it" : "them"}. Each secret letter is used at most once: exact hits spend the tally first, then the 1's take what is left, and the surplus guess letters score <b>0</b> even though the letter is in the word.`;
  if (Array.from(guess).some((c, i) => c !== word[i] && word.includes(c)) && right.includes("2"))
    return `A mix of 2's and 1's: pass 1 fixed the 2's, and pass 2 gave a 1 to each remaining guess letter that still had a free copy in the secret. The order is the whole point: 2's first, so no 1 can ever consume a letter an exact hit is owed.`;
  return `Every letter that is in the secret is out of place, so pass 1 marks no 2's and pass 2 hands a <b>1</b> to each guess letter that has a free copy of it in the secret.`;
}

// ── STEP — pass 1 marks the 2's and tallies the rest, pass 2 spends the tally ─
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">compare</span>(<span class="tok" data-t="arg">word, guess</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> <span class="tok" data-t="result">result = Array.<span class="fn">from</span>(guess, () =&gt; <span class="st">"0"</span>)</span>;`,
  },
  {
    ln: 3,
    html: `  <span class="k">const</span> <span class="tok" data-t="left">left = {}</span>;`,
  },
  {
    ln: 4,
    html: `  <span class="k">for</span> (<span class="k">let</span> <span class="tok" data-t="i1">i = 0</span>; i &lt; word.length; i++) {`,
  },
  {
    ln: 5,
    html: `    <span class="k">if</span> (<span class="tok" data-t="exact">guess[i] === word[i]</span>) <span class="tok" data-t="set2">result[i] = <span class="st">"2"</span></span>;`,
  },
  {
    ln: 6,
    html: `    <span class="k">else</span> <span class="tok" data-t="tally">left[word[i]] = (left[word[i]] ?? 0) + 1</span>;`,
  },
  { ln: 7, html: `  }` },
  {
    ln: 8,
    html: `  <span class="k">for</span> (<span class="k">let</span> <span class="tok" data-t="i2">i = 0</span>; i &lt; guess.length; i++) {`,
  },
  {
    ln: 9,
    html: `    <span class="k">if</span> (<span class="tok" data-t="skip">result[i] === <span class="st">"2"</span></span>) <span class="k">continue</span>;`,
  },
  {
    ln: 10,
    html: `    <span class="k">if</span> (<span class="tok" data-t="avail">(left[guess[i]] ?? 0) &gt; 0</span>) {`,
  },
  {
    ln: 11,
    html: `      <span class="tok" data-t="set1">result[i] = <span class="st">"1"</span></span>;`,
  },
  {
    ln: 12,
    html: `      <span class="tok" data-t="spend">left[guess[i]]--</span>;`,
  },
  { ln: 13, html: `    }` },
  { ln: 14, html: `  }` },
  {
    ln: 15,
    html: `  <span class="k">return</span> <span class="tok" data-t="ret">result.<span class="fn">join</span>(<span class="st">""</span>)</span>;`,
  },
  { ln: 16, html: `}` },
];

function trace(input: string): DbgStep[] {
  const steps: DbgStep[] = [];
  const p = parse(input);
  if (!p) {
    steps.push({
      line: 1,
      note: `Type a secret and a guess separated by a space: letters only, the same length (for example <code class='inl'>APPLE POPPA</code>).`,
      frames: [{ title: "compare(?, ?)", vars: {} }],
    });
    return steps;
  }
  const [word, guess] = p;
  const n = word.length;
  const result = Array.from(guess, () => "0");
  const left = new Map<string, number>();
  let i: number | null = null;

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
    const vars: Record<string, unknown> = { word: q(word), guess: q(guess) };
    if (i !== null) vars["i"] = i; // the loop counter exists only inside a loop
    if (line >= 2) vars["result"] = q(result.join("")); // `const result` is line 2
    const structs = [];
    if (line >= 3) structs.push({ label: "left", items: [...left].map(([k, v]) => `${k}:${v}`) }); // `const left` is line 3
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.result,
      frames: [
        {
          title: `compare(${q(word)}, ${q(guess)})`,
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
    `Two same-length words in, one string of digits out. Each secret letter can be used <b>at most once</b>, and exact hits get first claim. That ordering is why this takes two passes: a 1 can only be handed out once every 2 is known, or it might take a letter a later 2 was owed.`,
    { focus: "arg" },
  );
  S(
    2,
    `<code class='inl'>result</code> starts as <b>${n}</b> zeros, one per guess letter. A letter nobody claims stays 0.`,
    { focus: "result", changed: ["result"] },
  );
  S(
    3,
    `<code class='inl'>left</code> will count the secret letters that are <i>not</i> sitting under a matching guess letter: the ones still free to be a 1. It starts empty.`,
    { focus: "left" },
  );

  for (let k = 0; k < n; k++) {
    i = k;
    const w = word[k] ?? "";
    const g = guess[k] ?? "";
    const hit = g === w;
    if (hit) result[k] = "2";
    S(
      5,
      hit
        ? `Position <b>${k}</b>: guess <b>${esc(g)}</b> is the secret's <b>${esc(w)}</b>, so <code class='inl'>result[${k}]</code> becomes <b>2</b>. This letter is spoken for and is <i>not</i> added to <code class='inl'>left</code>: nothing else may claim it.`
        : `Position <b>${k}</b>: guess <b>${esc(g)}</b> vs secret <b>${esc(w)}</b>, not equal, so no 2 here. Line 6 files the secret's <b>${esc(w)}</b> as still free.`,
      {
        focus: hit ? "set2" : "exact",
        changed: ["i", ...(hit ? ["result"] : [])],
        eval: { expr: `${q(g)} === ${q(w)}`, val: hit },
      },
    );
    if (!hit) {
      left.set(w, (left.get(w) ?? 0) + 1);
      S(
        6,
        `<code class='inl'>left[${esc(q(w))}]</code> is now <b>${left.get(w)}</b>. Only the secret letters that no guess letter matched exactly end up here, which is exactly the supply of letters a 1 may draw from.`,
        { focus: "tally", changed: ["i"] },
      );
    }
  }
  i = null;

  for (let k = 0; k < n; k++) {
    i = k;
    const g = guess[k] ?? "";
    const is2 = result[k] === "2";
    S(
      9,
      is2
        ? `Position <b>${k}</b> is already a <b>2</b>, so pass 2 skips it with <code class='inl'>continue</code>: an exact hit does not also take a free letter.`
        : `Position <b>${k}</b> (guess <b>${esc(g)}</b>) is not a 2, so it may still earn a 1.`,
      {
        focus: "skip",
        changed: ["i"],
        eval: { expr: `result[${k}] === "2"`, val: is2 },
      },
    );
    if (is2) continue;
    const have = left.get(g) ?? 0;
    S(
      10,
      have > 0
        ? `<code class='inl'>left[${esc(q(g))}]</code> is <b>${have}</b>, so the secret still has a free <b>${esc(g)}</b> that no exact hit and no earlier guess letter used.`
        : `<code class='inl'>left[${esc(q(g))}]</code> is <b>${have}</b>${left.has(g) ? ": every free copy has already been handed out to an earlier guess letter" : ": the secret has no free copy of it at all"}. The letter stays <b>0</b>, even if it appears elsewhere in the word.`,
      { focus: "avail", changed: [], eval: { expr: `(left[${q(g)}] ?? 0) > 0`, val: have > 0 } },
    );
    if (have > 0) {
      result[k] = "1";
      S(
        11,
        `<code class='inl'>result[${k}]</code> becomes <b>1</b>: the letter is in the secret, in the wrong place.`,
        { focus: "set1", changed: ["i", "result"] },
      );
      left.set(g, have - 1);
      S(
        12,
        `Spend it: <code class='inl'>left[${esc(q(g))}]</code> drops to <b>${have - 1}</b>. That is how "at most as many times as the secret has it" is enforced, left to right.`,
        { focus: "spend", changed: ["i"] },
      );
    }
  }
  i = null;

  const final = result.join("");
  S(
    15,
    `<b>Return ${esc(q(final))}.</b> Pass 1 settled every 2 before any 1 was handed out, and the tally capped the 1's, so ${final.includes("1") ? "no letter is used twice" : "there was nothing left to hand out"}.`,
    { focus: "ret", done: true, result: q(final), ret: { value: q(final) } },
  );
  return steps;
}

export default {
  n: 110,
  id: "word-guesser",
  title: "Word Guesser",
  dates: ["2025-11-28"],
  statement: `Given two strings of the same length, a <b>secret word</b> and a <b>guess</b> (uppercase letters only), score the guess letter by letter: <b>"2"</b> if the letter is in the secret word in the same position, <b>"1"</b> if it is in the secret word but in a different position, <b>"0"</b> if it is not. Each letter in the secret word can be used <b>at most once</b>; exact matches are assigned first, then partial matches from left to right. A letter repeated in the guess can only match as many times as it appears in the secret. <span class="rule">Example: <code class="inl">compare("APPLE", "POPPA")</code> → <code class="inl">"10201"</code>. The first P is misplaced (1), O is absent (0), the second P is exact (2), the third P scores 0 because both P's in the secret are used, and A is misplaced (1).</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(n) — two passes",
      approach: `Two passes, because exact hits get first claim on a secret letter. Pass 1 walks the positions: a guess letter equal to the secret letter there is a <b>2</b>, and every other secret letter goes into a tally of letters still free. Pass 2 walks the guess again: each letter not already a 2 becomes a <b>1</b> only if the tally still holds a free copy, and spends it. The one-pass shortcut (a single tally of the whole secret, spent left to right) gives an early guess letter a "1" before a later exact hit on the same letter can claim it; flip the rule toggle to <b>one pass (the bug)</b> on <b>JAVASCRIPT / TYPESCRIPT</b> to watch it return <b>1010222222</b> where the grader wants <b>0000222222</b>. 1 to 6 are freeCodeCamp's. <b>CRANE / EAGLE</b> and <b>BANAL / AAAAA</b> are ours: a misplaced E before the exact E on a one-E secret, and five A's against two.`,
      code: `// Pass 1 marks every exact hit ("2") and tallies the secret letters that are still free.
// Pass 2 hands a "1" to each remaining guess letter only while the tally lasts.
// Doing it in two passes is what makes exact matches win a letter before any partial can.
function compare(word: string, guess: string): string {
  const result = Array.from(guess, () => "0");
  const left: Record<string, number> = {};
  for (let i = 0; i < word.length; i++) {
    if (guess[i] === word[i]) result[i] = "2";
    else left[word[i]] = (left[word[i]] ?? 0) + 1;
  }
  for (let i = 0; i < guess.length; i++) {
    if (result[i] === "2") continue;
    if ((left[guess[i]] ?? 0) > 0) {
      result[i] = "1";
      left[guess[i]]--;
    }
  }
  return result.join("");
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `Both passes unrolled, one position per step. Start on <b>APPLE POPPA</b> (the statement's example): pass 1 finds the single exact P and tallies the other four secret letters, then pass 2 gives the first P a 1, skips the 2, and finds the tally of P's empty for the third. <b>JAVASCRIPT TYPESCRIPT</b> shows pass 1 claiming six letters before pass 2 starts, and <b>BANAL AAAAA</b> watches the tally of A's run out. Type any secret and guess separated by a space, hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            type: "text",
            label: "secret guess =",
            value: "APPLE POPPA",
            presets: CASES.map(([w, g]) => `${w} ${g}`),
            hint: "two same-length words, separated by a space",
          },
        }),
    },
  ],
} satisfies Challenge;
