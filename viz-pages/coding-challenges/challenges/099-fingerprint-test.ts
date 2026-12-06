// #99 · Fingerprint Test — same length, then at most a tenth of the positions may differ.
// Two fingerprints match when they are the same length AND the characters that differ are at most 10% of that
// length. So: one length check, then walk the two strings in step and tally the positions where they disagree.
//   diff * 10 <= length   (the 10% test with whole numbers; diff <= length * 0.1 says the same for every length)
// The allowance is rarely a whole number: 35 characters allow 3.5 differences, which means 3 (official case 5 has
// 3 and matches; official case 6 has 4 and does not). Under 10 characters the allowance is below 1, so a short
// fingerprint has to match exactly: "cat" and "car" differ in one place of three and are NOT a match (case 8, ours).
// ONE approach, deliberately. Stopping the tally the moment it passes the allowance is the same walk with an early
// exit: same mental model, same O(n), and on the inputs a page can show there is no gap worth a tab to watch
// (CONTRIBUTING Tier 3 §1-§3). Its only effect is the order the verdict is reached in.
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

// The 6 official freeCodeCamp cases in the grader's order, then two of ours.
//   1 helloworld / helloworld                  identical: 0 differences
//   2 helloworld / helloworlds                 different lengths: false before any character is compared
//   3 helloworld / jelloworld                  1 of 10 = exactly 10%: the boundary, and it still matches
//   4 the quick brown fox ... (same)           a long identical pair, 35 characters
//   5 theslick... / thequick...hazydog         3 differences of 35 (allowance 3.5): matches
//   6 thequick...lazydog / ...hazycat          4 differences of 35: one over the allowance, no match
//   7 helloworld / jellowarld                  ours: 2 of 10 = 20%, one step past the boundary of case 3
//   8 cat / car                                ours: short strings have an allowance below 1, so any difference fails
const CASES: { a: string; b: string; want?: boolean }[] = [
  { a: "helloworld", b: "helloworld", want: true },
  { a: "helloworld", b: "helloworlds", want: false },
  { a: "helloworld", b: "jelloworld", want: true },
  {
    a: "thequickbrownfoxjumpsoverthelazydog",
    b: "thequickbrownfoxjumpsoverthelazydog",
    want: true,
  },
  {
    a: "theslickbrownfoxjumpsoverthelazydog",
    b: "thequickbrownfoxjumpsoverthehazydog",
    want: true,
  },
  {
    a: "thequickbrownfoxjumpsoverthelazydog",
    b: "thequickbrownfoxjumpsoverthehazycat",
    want: false,
  },
  { a: "helloworld", b: "jellowarld" },
  { a: "cat", b: "car" },
];
const OFFICIAL = 6; // CASES[0..5] are freeCodeCamp's; the rest are ours.

interface Verdict {
  sameLength: boolean;
  diffs: number[]; // indexes where the strings disagree (only meaningful when the lengths agree)
  limit: number; // the most differences allowed: floor(length / 10)
  match: boolean;
}
function judge(a: string, b: string): Verdict {
  const sameLength = a.length === b.length;
  const diffs: number[] = [];
  if (sameLength) for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diffs.push(i);
  return {
    sameLength,
    diffs,
    limit: Math.floor(a.length / 10),
    match: sameLength && diffs.length * 10 <= a.length,
  };
}

const wantOf = (a: string, b: string) =>
  CASES.slice(0, OFFICIAL).find((c) => c.a === a && c.b === b)?.want;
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
    .fp-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .fp-cols { display:flex; flex-wrap:wrap; gap:3px; }
    .fp-col { display:flex; flex-direction:column; border:1px solid var(--border); border-radius:5px; overflow:hidden; }
    .fp-col span { font:700 13px var(--mono); width:20px; text-align:center; padding:3px 0; background:var(--panel-2); }
    .fp-col span + span { border-top:1px solid var(--border); }
    .fp-col.bad { border-color:var(--danger); }
    .fp-col.bad span { color:var(--danger); }
    .fp-col.pad span { color:var(--muted); font-weight:400; }
    .fp-bar { display:flex; gap:2px; align-self:flex-start; }
    .fp-bar i { width:16px; height:10px; border-radius:2px; background:var(--panel-2); border:1px solid var(--border); }
    .fp-bar i.used { background:var(--warn); border-color:var(--warn); }
    .fp-bar i.over { background:var(--danger); border-color:var(--danger); }
    .fp-cap { font:12px var(--mono); color:var(--muted); }
    .fp-cap b { color:var(--text); }
  `,
    ),
  );
}

// ── DEMO ─────────────────────────────────────────────────────────────────────
function mount(host: HTMLElement) {
  ensureStyle();
  const ctl = el("div", "controls");
  const ia = el("input");
  const ib = el("input");
  for (const [inp, v] of [
    [ia, CASES[4]?.a ?? ""],
    [ib, CASES[4]?.b ?? ""],
  ] as const) {
    inp.type = "text";
    inp.value = v;
    inp.style.width = "300px";
  }
  ctl.append(el("span", "ctl-label", "A ="), ia, el("span", "ctl-label", "B ="), ib);
  const pre = el("div", "controls");
  CASES.forEach((cs, i) => {
    const b = el("button", "chip", `${i + 1}`);
    b.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    b.addEventListener("click", () => {
      ia.value = cs.a;
      ib.value = cs.b;
      render();
    });
    pre.append(b);
  });
  const out = el("div");
  host.append(ctl, pre, out);
  ia.addEventListener("input", render);
  ib.addEventListener("input", render);
  render();

  function render() {
    const a = ia.value;
    const b = ib.value;
    const v = judge(a, b);
    const want = wantOf(a, b);
    out.innerHTML = "";
    const wrap = el("div", "fp-wrap");
    const line = el("div", "result-line");
    line.append(
      el(
        "span",
        `badge ${want === undefined || want === v.match ? "ok" : "no"}`,
        `isMatch(${esc(q(a))}, ${esc(q(b))}) → ${v.match}`,
      ),
    );
    if (want !== undefined)
      line.append(el("span", "more", "matches freeCodeCamp's expected output"));
    wrap.append(line);

    const cols = el("div", "fp-cols");
    const len = Math.max(a.length, b.length);
    for (let i = 0; i < len; i++) {
      const ca = a[i];
      const cb = b[i];
      const pad = ca === undefined || cb === undefined;
      const bad = !pad && ca !== cb;
      const c = el("div", `fp-col${bad ? " bad" : ""}${pad ? " pad" : ""}`);
      c.append(el("span", null, esc(ca ?? "·")), el("span", null, esc(cb ?? "·")));
      cols.append(c);
    }
    wrap.append(cols);

    if (!v.sameLength) {
      wrap.append(
        el(
          "div",
          "fp-cap",
          `Lengths <b>${a.length}</b> and <b>${b.length}</b> differ, so the answer is <b>false</b> before a single character is compared.`,
        ),
      );
    } else {
      const bar = el("div", "fp-bar");
      const slots = Math.max(v.limit, v.diffs.length);
      for (let i = 0; i < slots; i++)
        bar.append(el("i", i < v.limit ? (i < v.diffs.length ? "used" : "") : "over"));
      wrap.append(
        el(
          "div",
          "fp-cap",
          `<b>${v.diffs.length}</b> differing of <b>${a.length}</b> characters = ${a.length === 0 ? "0" : ((v.diffs.length / a.length) * 100).toFixed(1)}%. The allowance is ${a.length} ÷ 10 = <b>${a.length / 10}</b>, so at most <b>${v.limit}</b> may differ. Each box is one allowed difference; red is past it.`,
        ),
        bar,
      );
    }
    wrap.append(el("div", "note", noteFor(a, v)));
    out.append(wrap);
  }
}

// What did THIS input exercise?
function noteFor(a: string, v: Verdict) {
  if (!v.sameLength)
    return "A different length is an automatic fail: there is no way to line the characters up, and the 10% rule is measured against a length both strings share.";
  if (a.length === 0)
    return "Two empty fingerprints: no positions, no differences, and 0 ≤ 0, so they match.";
  if (a.length < 10)
    return v.diffs.length === 0
      ? "Under 10 characters the allowance is below one difference, so a short fingerprint has to match exactly. These do."
      : `Under 10 characters the allowance ${a.length / 10} is below one difference, so <b>any</b> difference fails: ${v.diffs.length} of ${a.length} is enough to reject.`;
  if (v.diffs.length === 0) return "No position differs, so the tally is 0 and 0 ≤ the allowance.";
  const exact = a.length % 10 === 0 && v.diffs.length * 10 === a.length;
  if (exact)
    return `${v.diffs.length} of ${a.length} is <b>exactly</b> 10%. The rule says the differences must not <em>exceed</em> 10%, so the boundary matches: the comparison is <code class='inl'>&lt;=</code>, not <code class='inl'>&lt;</code>.`;
  if (a.length % 10 !== 0)
    return `The allowance ${a.length / 10} is not a whole number, so only its floor counts: ${v.limit} difference${v.limit === 1 ? "" : "s"} ${v.match ? `is the most; ${v.diffs.length} fits` : `is the most; ${v.diffs.length} is over`}. Writing it as <code class='inl'>diff * 10 &lt;= length</code> avoids the fraction.`;
  return v.match
    ? `${v.diffs.length} differences are within the ${v.limit} allowed.`
    : `${v.diffs.length} differences is more than the ${v.limit} allowed, so these are not a match.`;
}

// ── STEP — length check, then tally the disagreeing positions ────────────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">isMatch</span>(<span class="tok" data-t="arg">fingerprintA, fingerprintB</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">if</span> (<span class="tok" data-t="len">fingerprintA.length !== fingerprintB.length</span>) <span class="k">return</span> <span class="k">false</span>;`,
  },
  {
    ln: 3,
    html: `  <span class="k">let</span> <span class="tok" data-t="diff">diff</span> = <span class="tok" data-t="zero">0</span>;`,
  },
  {
    ln: 4,
    html: `  <span class="k">for</span> (<span class="k">let</span> <span class="tok" data-t="i">i</span> = 0; i &lt; fingerprintA.length; i++) {`,
  },
  {
    ln: 5,
    html: `    <span class="k">if</span> (<span class="tok" data-t="test">fingerprintA[i] !== fingerprintB[i]</span>) <span class="tok" data-t="inc">diff++</span>;`,
  },
  { ln: 6, html: `  }` },
  {
    ln: 7,
    html: `  <span class="k">return</span> <span class="tok" data-t="ret">diff * 10 &lt;= fingerprintA.length</span>;`,
  },
  { ln: 8, html: `}` },
];

function trace(idx: number): DbgStep[] {
  const cs = CASES[Math.max(1, Math.min(CASES.length, idx)) - 1];
  if (!cs) throw new Error("no case");
  const { a, b } = cs;
  const v = judge(a, b);
  const steps: DbgStep[] = [];
  const title = `isMatch(${q(a.length > 12 ? `${a.slice(0, 10)}…` : a)}, …)`;
  const resultStr = String(v.match);

  const S = (
    line: number,
    note: string,
    x: {
      focus?: string;
      changed?: string[];
      eval?: { expr: string; val: boolean };
      done?: boolean;
      i?: number;
      diff?: number;
      found?: number[];
    } = {},
  ) => {
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = { fingerprintA: q(a), fingerprintB: q(b) };
    if (line >= 3 && v.sameLength) vars["diff"] = x.diff ?? 0;
    if (line >= 4 && line <= 5 && x.i !== undefined) vars["i"] = x.i;
    const structs: { label: string; items: string[]; newest?: boolean }[] = [];
    if (line >= 3 && v.sameLength)
      structs.push({
        label: "differing positions",
        items: (x.found ?? []).map((k) => `${k}: ${a[k]} ≠ ${b[k]}`),
        newest: line === 5 && x.changed?.includes("diff") === true,
      });
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? resultStr : undefined,
      frames: [
        {
          title,
          vars,
          changed: x.changed ?? [],
          structs,
          ret: x.done ? { value: resultStr } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `Two fingerprints of ${a.length} and ${b.length} characters. They match only if they are the <b>same length</b> and at most a tenth of the positions differ. The length comes first because the percentage needs one length to be a percentage of.`,
    { focus: "arg" },
  );
  if (!v.sameLength) {
    S(
      2,
      `${a.length} ≠ ${b.length}, so the strings cannot be lined up position by position. Return <b>false</b> now: no character is ever compared.`,
      {
        focus: "len",
        eval: { expr: `${a.length} !== ${b.length}`, val: true },
        done: true,
      },
    );
    return steps;
  }
  S(2, `Both have ${a.length} characters, so the check passes and the comparison can start.`, {
    focus: "len",
    eval: { expr: `${a.length} !== ${b.length}`, val: false },
  });
  S(
    3,
    `The tally of differing positions starts at 0. It is a separate number from the length because the rule compares the two at the end.`,
    { focus: "diff", changed: ["diff"], diff: 0, found: [] },
  );
  const found: number[] = [];
  for (let i = 0; i < a.length; i++) {
    const differs = a[i] !== b[i];
    if (differs) found.push(i);
    S(
      5,
      differs
        ? `Position ${i}: <b>${esc(a.charAt(i))}</b> vs <b>${esc(b.charAt(i))}</b> disagree, so the tally goes to <b>${found.length}</b>.`
        : `Position ${i}: both are <b>${esc(a.charAt(i))}</b>. Nothing to add; the tally stays at ${found.length}.`,
      {
        focus: differs ? "inc" : "test",
        changed: differs ? ["i", "diff"] : ["i"],
        eval: { expr: `${q(a.charAt(i))} !== ${q(b.charAt(i))}`, val: differs },
        i,
        diff: found.length,
        found: [...found],
      },
    );
  }
  S(
    7,
    `${v.diffs.length} differences × 10 = ${v.diffs.length * 10}, against a length of ${a.length}. ${
      v.match
        ? `${v.diffs.length * 10} ≤ ${a.length}, so ${v.diffs.length} is within the ${a.length / 10} allowed (${v.limit} whole differences): <b>match</b>.`
        : `${v.diffs.length * 10} is more than ${a.length}: ${v.diffs.length} is over the ${a.length / 10} allowed, so <b>not a match</b>.`
    } Multiplying instead of dividing keeps the 10% test in whole numbers.`,
    {
      focus: "ret",
      eval: { expr: `${v.diffs.length} * 10 <= ${a.length}`, val: v.match },
      diff: v.diffs.length,
      found: [...v.diffs],
      done: true,
    },
  );
  return steps;
}

export default {
  n: 99,
  id: "fingerprint-test",
  title: "Fingerprint Test",
  dates: ["2025-11-17"],
  statement: `Given two strings representing fingerprints, determine if they are a match using the following rules. Each fingerprint consists only of lowercase letters (<code class="inl">a-z</code>). Two fingerprints are a match if they are the <b>same length</b> and the number of differing characters does not exceed <b>10%</b> of the fingerprint length. <span class="rule">Example: <code class="inl">isMatch("helloworld", "jelloworld")</code> → <code class="inl">true</code> (1 differing character of 10), while <code class="inl">isMatch("helloworld", "helloworlds")</code> → <code class="inl">false</code> (lengths differ).</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(n)",
      approach: `Reject a length mismatch first, then walk both strings together and count the positions where the characters disagree. The test is <code class='inl'>diff * 10 &lt;= length</code>: "does not exceed 10%" is <b>at most</b>, so exactly 10% still matches (case 3, 1 of 10), and multiplying keeps the allowance whole (35 characters allow 3.5, so 3 passes in case 5 and 4 fails in case 6). Under 10 characters nothing may differ (case 8, ours). The grid shows the two strings column by column with the differing positions in red. Type your own pair or pick a case; 1 to 6 are freeCodeCamp's.`,
      code: `// Same length, then at most a tenth of the positions may differ.
function isMatch(fingerprintA: string, fingerprintB: string): boolean {
  if (fingerprintA.length !== fingerprintB.length) return false;
  let diff = 0;
  for (let i = 0; i < fingerprintA.length; i++) {
    if (fingerprintA[i] !== fingerprintB[i]) diff++;
  }
  return diff * 10 <= fingerprintA.length;
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `The length check, then one step per position. Start on <b>case 5</b> and watch the tally reach 3 on 35 characters, then see <b>case 6</b> reach 4 and fail. <b>Case 2</b> returns at the length check without comparing anything. <b>Case 3</b> ends on exactly 10%, and <b>case 7</b> (ours) is the same pair with one more difference. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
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
