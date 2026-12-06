// #89 · Counting Cards — C(52, k): n!/(k!(n-k)!), but most of it cancels before you multiply.
// Two approaches, each paired with its own line-by-line step-through debugger:
//   • BRUTE — build 52!, k! and (52 - k)! in full, then divide. Roughly 100 big multiplications, and the
//             numerator is a 68-digit number, to throw almost all of it away: every factor up to the longer
//             of the two denominator factorials appears on both sides and cancels.
//   • OPT   — cancel first. Only min(k, 52 - k) factors survive, and C(n, k) = C(n, n - k) says which k to
//             use. Multiply them in one at a time, dividing by i straight away; the running value after step i
//             is itself a binomial, C(52 - m + i, i), so every division is exact.
// Both pass all 6 official tests, so the grader never tells them apart; the cost gap is ours to show.
// Be honest about its size: the deck is fixed at 52, so this is a constant-factor win (about 103 big-number
// operations against at most 52, and 4 against 103 on k = 50), not an asymptotic one. It is a real change of
// model (build the whole formula vs. cancel it on paper first), and the op counter and the cancelled cells
// make it visible, which is why it earns two tabs.
// The precision trap, and why BigInt is in BOTH variants:
//   - 52! is a 68-digit number; a Number holds integers exactly only to 2^53 (about 9 x 10^15). The obvious
//     Number factorial ratio still passes all six official tests (5 -> 2598960, 10 -> 15820024220 happen to
//     round clean), but it is wrong for 19 of the 52 inputs: combinations(3) comes out 22100.000000000004.
//     Case 3 is ours for exactly that reason.
//   - Even the cancelled product is not safe in Number: at k = 26 the multiply-then-divide step holds
//     about 1.29 x 10^16 before dividing, just past 2^53. So the arithmetic is BigInt and only the final
//     answer is converted back. That conversion is exact, since the largest C(52, k) is C(52, 26) =
//     495,918,532,948,104, under 2^53. The grader needs a Number (it uses strict equality), never a BigInt.
// Flip the Approach toggle on k = 50 (or 10) to see the same answer reached with a very different bill.
import { el, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgFrame, DbgStep } from "./lib/shared.js";

const DECK = 52;

// All 6 official freeCodeCamp cases in the grader's order, then two of ours.
//   52  the whole deck: one way, nothing to multiply on the optimized side
//   1   a single card: one survivor (52)
//   2   a pair
//   5   a poker hand: 2,598,960
//   10  15,820,024,220: where the 100-odd multiplications and the 68-digit numerator start to look silly
//   50  C(52,50) = C(52,2): same answer as case 3 via symmetry, 2 survivors against a ~103-op full build
//   3   ours: the Number-factorial trap, 22100.000000000004 instead of 22100
//   26  ours: the biggest answer (495,918,532,948,104) and the case where symmetry saves nothing
const PRESETS = [52, 1, 2, 5, 10, 50, 3, 26];
const OFFICIAL: Record<number, number> = {
  52: 1,
  1: 52,
  2: 1326,
  5: 2598960,
  10: 15820024220,
  50: 1326,
};
const OFFICIAL_COUNT = 6; // PRESETS[0..5] are freeCodeCamp's.

const clampCards = (v: number) => Math.max(1, Math.min(DECK, Math.floor(v) || 1));
const fmt = (x: number | bigint) => x.toLocaleString("en-US");
const digits = (b: bigint) => b.toString().length;
// A long BigInt would blow out the state panel; keep its head and its length.
const big = (b: bigint) => {
  const s = b.toString();
  return s.length <= 15 ? s : `${s.slice(0, 4)}…(${s.length} digits)`;
};

interface Run {
  answer: number;
  ops: number; // every big-number multiply or divide
  peak: number; // digits in the biggest number ever held
}
function bruteRun(k: number): Run {
  let ops = 0;
  let peak = 1;
  const factorial = (x: number) => {
    let r = 1n;
    for (let i = 2; i <= x; i++) {
      r *= BigInt(i);
      ops++;
    }
    peak = Math.max(peak, digits(r));
    return r;
  };
  const top = factorial(DECK);
  const bottom = factorial(k) * factorial(DECK - k);
  ops += 2; // the bottom product, then the one division
  return { answer: Number(top / bottom), ops, peak };
}

interface SurvRun extends Run {
  m: number; // survivors = min(k, 52 - k)
  history: bigint[]; // r after each pass, starting from 1
}
function survRun(k: number): SurvRun {
  const m = Math.min(k, DECK - k);
  let r = 1n;
  let ops = 0;
  let peak = 1;
  const history = [r];
  for (let i = 1; i <= m; i++) {
    const p = r * BigInt(DECK - m + i);
    peak = Math.max(peak, digits(p));
    r = p / BigInt(i);
    ops += 2;
    history.push(r);
  }
  return { answer: Number(r), ops, peak, m, history };
}

// What the obvious Number version returns. Wrong for some k, and the official set avoids every one of them.
function floatCombos(k: number) {
  const f = (x: number) => {
    let r = 1;
    for (let i = 2; i <= x; i++) r *= i;
    return r;
  };
  return f(DECK) / (f(k) * f(DECK - k));
}
const FLOAT_BAD = Array.from({ length: DECK }, (_, i) => i + 1).filter(
  (k) => floatCombos(k) !== survRun(k).answer,
).length;

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .ccd-wrap { display:flex; flex-direction:column; gap:12px; }
    .ccd-grid { display:flex; flex-wrap:wrap; gap:4px; }
    .ccd-c { min-width:34px; padding:4px 5px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); font:12px var(--mono); text-align:center; }
    .ccd-c.s { border-color:var(--good); background:color-mix(in srgb, var(--good) 14%, transparent); color:var(--good); font-weight:700; }
    .ccd-c.w { border-color:var(--danger); color:var(--danger); }
    .ccd-c.skip { opacity:.35; border-style:dashed; }
    .ccd-run { display:flex; flex-wrap:wrap; gap:4px; }
    .ccd-r { font:12px var(--mono); padding:3px 7px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); }
    .ccd-r.last { border-color:var(--good); color:var(--good); font-weight:700; }
    .ccd-vs { font:12px var(--mono); color:var(--muted); }
    .ccd-vs b { color:var(--text); }
    .ccd-vs .hot { color:var(--danger); }
    .ccd-vs .hot b { color:var(--danger); }
  `,
    ),
  );
}

// One number input plus the preset chips, shared by both demos. Calls render(k, out) on every change.
function controls(host: HTMLElement, render: (k: number, out: HTMLElement) => void) {
  ensureStyle();
  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "number";
  inp.min = "1";
  inp.max = String(DECK);
  inp.value = "50";
  inp.style.width = "80px";
  ctl.append(el("span", "ctl-label", "cards ="), inp, el("span", "ctl-label", `1–${DECK}`));
  const pre = el("div", "controls");
  PRESETS.forEach((v, i) => {
    const b = el("button", "chip", String(v));
    b.title = i < OFFICIAL_COUNT ? "official freeCodeCamp case" : "ours";
    b.addEventListener("click", () => {
      inp.value = String(v);
      go();
    });
    pre.append(b);
  });
  const out = el("div");
  host.append(ctl, pre, out);
  inp.addEventListener("input", go);
  go();
  function go() {
    const k = clampCards(Number(inp.value));
    out.innerHTML = "";
    render(k, out);
  }
}

function badge(k: number, answer: number) {
  const want = OFFICIAL[k];
  const line = el("div", "result-line");
  line.append(
    el(
      "span",
      `badge ${want === undefined || want === answer ? "ok" : "no"}`,
      `combinations(${k}) → ${fmt(answer)}`,
    ),
  );
  if (want !== undefined)
    line.append(el("span", "more", `matches freeCodeCamp's expected ${fmt(want)}`));
  return line;
}

// Factors 2..52 of the numerator. Everything up to the longer denominator factorial cancels; the rest survives.
function factorGrid(k: number, showCancelled: boolean) {
  const longest = Math.max(k, DECK - k);
  const grid = el("div", "ccd-grid");
  for (let f = 2; f <= DECK; f++) {
    const cancels = f <= longest;
    const c = el("div", `ccd-c ${cancels ? (showCancelled ? "w" : "skip") : "s"}`, String(f));
    c.title = cancels
      ? `${f} is in 52! and in ${f <= k && f <= DECK - k ? "both denominator factorials" : "a denominator factorial"}: it cancels`
      : `${f} has no partner below, so it survives into the answer`;
    grid.append(c);
  }
  return grid;
}

function floatLine(k: number) {
  const f = floatCombos(k);
  const exact = survRun(k).answer;
  return f === exact
    ? `A plain-Number factorial ratio happens to be exact here, but it is wrong for <b>${FLOAT_BAD} of the ${DECK}</b> inputs. Try <b>3</b>.`
    : `<span class="hot">A plain-Number factorial ratio gives <b>${f}</b> here, not ${fmt(exact)}.</span> 52! has 68 digits and a Number only holds integers exactly to 2<sup>53</sup>.`;
}

function mountBrute(host: HTMLElement) {
  controls(host, (k, out) => {
    const r = bruteRun(k);
    const s = survRun(k);
    const wrap = el("div", "ccd-wrap");
    wrap.append(badge(k, r.answer));
    wrap.append(
      el(
        "div",
        "muted",
        `The 51 factors multiplied into 52!, red where the denominator cancels them again (${DECK - s.m - 1} of 51):`,
      ),
      factorGrid(k, true),
      el(
        "div",
        "ccd-vs",
        `<span class="opcount hot"><span class="n">${fmt(r.ops)}</span> big-number ops</span> · biggest number held <b>${r.peak}</b> digits · the cancelled version needs <b>${fmt(s.ops)}</b> ops and <b>${s.peak}</b> digits`,
      ),
      el("div", "ccd-vs", floatLine(k)),
      el("div", "note", bruteNote(k, r, s)),
    );
    out.append(wrap);
  });
}

function bruteNote(k: number, r: Run, s: SurvRun) {
  const survivors =
    s.m === 0
      ? "none of them survive: the denominator is 52! itself"
      : `only the last <b>${s.m}</b> survive`;
  return `Three factorials are built in full: 52! (51 multiplications, ${r.peak} digits), then ${k}! and ${DECK - k}!, then one product and one division, <b>${fmt(r.ops)}</b> operations in all. Of the 51 factors in 52!, ${survivors}; the rest reappear in the longer denominator factorial and are divided straight back out. The arithmetic is BigInt because 52! is far past 2<sup>53</sup>, and only the final answer is turned back into a Number (the grader's strict equality rejects a BigInt).`;
}

function mountSurv(host: HTMLElement) {
  controls(host, (k, out) => {
    const s = survRun(k);
    const b = bruteRun(k);
    const wrap = el("div", "ccd-wrap");
    wrap.append(badge(k, s.answer));
    const run = el("div", "ccd-run");
    s.history.forEach((v, i) => {
      const chip = el("span", `ccd-r${i === s.history.length - 1 ? " last" : ""}`, fmt(v));
      chip.title = i === 0 ? "start" : `after step ${i}: C(${DECK - s.m + i}, ${i})`;
      run.append(chip);
    });
    wrap.append(
      el(
        "div",
        "muted",
        `Only the ${s.m} surviving factor${s.m === 1 ? "" : "s"} are multiplied in (green); the cancelled ones are never touched:`,
      ),
      factorGrid(k, false),
      el(
        "div",
        "muted",
        "The running value r after each step. Each one is a binomial coefficient, which is why every division is exact:",
      ),
      run,
      el(
        "div",
        "ccd-vs",
        `<span class="opcount cool"><span class="n">${fmt(s.ops)}</span> big-number ops</span> · biggest number held <b>${s.peak}</b> digits · building the full factorials takes <b>${fmt(b.ops)}</b> ops and <b>${b.peak}</b> digits`,
      ),
      el("div", "note", survNote(k, s)),
    );
    out.append(wrap);
  });
}

function survNote(k: number, s: SurvRun) {
  const sym =
    k > DECK - k
      ? `Choosing ${k} cards to keep is the same as choosing ${DECK - k} to leave out, so <code class='inl'>C(52, ${k}) = C(52, ${DECK - k})</code> and only <b>${s.m}</b> factors are needed instead of ${k}.`
      : k === DECK - k
        ? `${k} is exactly half the deck, the one case where symmetry saves nothing: all ${s.m} factors are needed, and the answer is the largest of all.`
        : `${k} is at most half the deck, so it is already the shorter side: <b>${s.m}</b> factors.`;
  if (s.m === 0)
    return `Taking the whole deck leaves no factor to multiply: the loop never runs and <code class='inl'>r</code> stays <b>1</b>. There is one way to do it.`;
  return `${sym} Each step multiplies in the next survivor and divides by <code class='inl'>i</code> at once, so the value stays small (never more than <b>${s.peak}</b> digits against 68) and divides exactly, with no remainder to round. It is still BigInt: the product just before a division reaches about 1.3 x 10<sup>16</sup> at 26 cards, a hair past 2<sup>53</sup>.`;
}

// ── STEP — shared plumbing ────────────────────────────────────────────────
type X = {
  focus?: string;
  changed?: string[];
  eval?: { expr: string; val: boolean };
  done?: boolean;
};

// Every card count 1-52 is a valid trace input, so the box is bounded by the deck, not by a list.
const stepInput = {
  label: "cards =",
  value: 50,
  min: 1,
  max: DECK,
  presets: PRESETS,
  hint: `1–${DECK}; 52, 1, 2, 5, 10, 50 official; 3, 26 ours`,
};

// ── STEP: three factorials ────────────────────────────────────────────────
const SRC_FACT = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">factorial</span>(<span class="tok" data-t="fx">x</span>) {`,
  },
  { ln: 2, html: `  <span class="k">let</span> <span class="tok" data-t="finit">r = 1n</span>;` },
  {
    ln: 3,
    html: `  <span class="k">for</span> (<span class="k">let</span> <span class="tok" data-t="floop">i = 2; i &lt;= x</span>; i++) <span class="tok" data-t="fbody">r *= BigInt(i)</span>;`,
  },
  { ln: 4, html: `  <span class="k">return</span> <span class="tok" data-t="fret">r</span>;` },
  { ln: 5, html: `}` },
  {
    ln: 6,
    html: `<span class="k">function</span> <span class="fn">combinations</span>(<span class="tok" data-t="arg">cards</span>) {`,
  },
  {
    ln: 7,
    html: `  <span class="k">const</span> top = <span class="tok" data-t="top">factorial(52)</span>;`,
  },
  {
    ln: 8,
    html: `  <span class="k">const</span> bottom = <span class="tok" data-t="bottom">factorial(cards) * factorial(52 - cards)</span>;`,
  },
  {
    ln: 9,
    html: `  <span class="k">return</span> <span class="tok" data-t="ret">Number(top / bottom)</span>;`,
  },
  { ln: 10, html: `}` },
];

function traceFact(input: number) {
  const cards = clampCards(input);
  const other = DECK - cards;
  const longest = Math.max(cards, other);
  const shortest = Math.min(cards, other);
  const steps: DbgStep[] = [];
  let top: bigint | undefined;
  let bottom: bigint | undefined;
  let ops = 0;

  const outer = (changed: string[] = [], done?: number): DbgFrame => {
    // A name appears in the panel only once the line that assigns it has run.
    const vars: Record<string, unknown> = { cards };
    if (top !== undefined) vars["top"] = big(top);
    if (bottom !== undefined) vars["bottom"] = big(bottom);
    return {
      title: `combinations(${cards})`,
      vars,
      changed,
      structs: [],
      ret: done !== undefined ? { value: done } : undefined,
    };
  };
  const S = (
    line: number,
    note: string,
    x: X & { inner?: DbgFrame; outerChanged?: string[]; answer?: number } = {},
  ) => {
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? String(x.answer) : undefined,
      frames: [outer(x.outerChanged, x.done ? x.answer : undefined), ...(x.inner ? [x.inner] : [])],
    });
  };

  // Runs factorial(x) as a pushed frame. role says whose factorial it is, for the notes.
  const runFact = (x: number, role: "top" | "left" | "right"): bigint => {
    let r = 1n;
    const frame = (
      line: number,
      i: number | undefined,
      changed: string[],
      ret?: bigint,
    ): DbgFrame => {
      const vars: Record<string, unknown> = { x };
      if (line >= 2) vars["r"] = big(r);
      if (i !== undefined) vars["i"] = i;
      return {
        title: `factorial(${x})`,
        vars,
        changed,
        structs: [],
        ret: ret !== undefined ? { value: big(ret) } : undefined,
      };
    };
    S(
      1,
      `Call <code class='inl'>factorial(${x})</code>: a new frame, with its own <code class='inl'>r</code> and <code class='inl'>i</code>.`,
      {
        focus: "fx",
        inner: frame(1, undefined, ["x"]),
      },
    );
    S(
      2,
      `<code class='inl'>r</code> starts at <b>1n</b>, a BigInt. A plain <code class='inl'>1</code> would make every <code class='inl'>*=</code> a Number multiply, and Number rounds as soon as the product passes 2<sup>53</sup> (about 9 x 10<sup>15</sup>), which 19! already does.`,
      {
        focus: "finit",
        inner: frame(2, undefined, ["r"]),
      },
    );
    if (x < 2) {
      S(
        3,
        `<code class='inl'>i = 2</code> is already past <code class='inl'>x = ${x}</code>, so there is nothing to multiply: ${x}! is 1 by definition, and 0 cards from the other side costs nothing.`,
        {
          focus: "floop",
          eval: { expr: `2 <= ${x}`, val: false },
          inner: frame(3, 2, []),
        },
      );
    }
    for (let i = 2; i <= x; i++) {
      r *= BigInt(i);
      ops++;
      let why: string;
      if (role === "top") {
        why =
          i <= longest
            ? `${i} is also a factor of the longer denominator factorial (which runs to ${longest}), so this multiplication is wasted: it will be divided straight back out.`
            : `${i} is above ${longest}, so nothing below cancels it. One of the ${shortest} survivors.`;
      } else {
        why = `Building ${x}! for the denominator, ${i === 2 ? "one factor at a time" : `r is now ${i}!`}.`;
      }
      S(
        3,
        `<code class='inl'>r *= ${i}</code>. ${why}${i === x ? " That is the last factor." : ""}`,
        {
          focus: "fbody",
          inner: frame(3, i, ["r", "i"]),
        },
      );
    }
    S(
      4,
      `Return <b>${big(r)}</b>${digits(r) > 15 ? `, a ${digits(r)}-digit number` : ""}. That took <b>${Math.max(0, x - 1)}</b> multiplications.`,
      {
        focus: "fret",
        inner: frame(4, undefined, [], r),
      },
    );
    return r;
  };

  S(
    6,
    `Count the ways to pick <b>${cards}</b> cards from ${DECK} when order does not matter: <code class='inl'>52! / (${cards}! x ${other}!)</code>. This version builds that formula literally.`,
    {
      focus: "arg",
    },
  );
  S(
    7,
    `<code class='inl'>top</code> is the numerator, 52!. Building it multiplies 51 factors, and most of them will turn out to be wasted.`,
    {
      focus: "top",
    },
  );
  top = runFact(DECK, "top");
  S(
    7,
    `<code class='inl'>top</code> is <b>52!</b>, ${digits(top)} digits. A Number would have rounded it long ago, which is why everything here is BigInt.`,
    {
      focus: "top",
      outerChanged: ["top"],
    },
  );
  S(
    8,
    `<code class='inl'>bottom</code> is ${cards}! x ${other}!, two more factorials. The longer of them runs to ${longest}, so every factor of 52! up to ${longest} is about to appear on both sides of the fraction.`,
    {
      focus: "bottom",
    },
  );
  const left = runFact(cards, "left");
  S(8, `${cards}! = <b>${big(left)}</b>. Now the other half of the denominator.`, {
    focus: "bottom",
  });
  const right = runFact(other, "right");
  bottom = left * right;
  ops++;
  S(8, `Multiply the two: <code class='inl'>bottom</code> = <b>${big(bottom)}</b>.`, {
    focus: "bottom",
    outerChanged: ["bottom"],
  });
  ops++;
  const answer = Number(top / bottom);
  S(
    9,
    `Divide, then convert: <code class='inl'>top / bottom</code> is a whole number (${fmt(answer)}), and <code class='inl'>Number(…)</code> is exact because C(52, k) never exceeds C(52, 26), under 2<sup>53</sup>. The grader compares with strict equality, so it has to be a Number, not a BigInt. Total <b>${fmt(ops)}</b> big-number operations; the survivors-only trace does the same job in at most 52.`,
    {
      focus: "ret",
      done: true,
      answer,
    },
  );
  return steps;
}

// ── STEP: multiply the survivors ──────────────────────────────────────────
const SRC_SURV = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">combinations</span>(<span class="tok" data-t="arg">cards</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> k = <span class="tok" data-t="k">Math.min(cards, 52 - cards)</span>;`,
  },
  { ln: 3, html: `  <span class="k">let</span> <span class="tok" data-t="init">r = 1n</span>;` },
  {
    ln: 4,
    html: `  <span class="k">for</span> (<span class="k">let</span> <span class="tok" data-t="loop">i = 1; i &lt;= k</span>; i++) {`,
  },
  {
    ln: 5,
    html: `    <span class="tok" data-t="step">r = (r * BigInt(52 - k + i)) / BigInt(i)</span>;`,
  },
  { ln: 6, html: `  }` },
  {
    ln: 7,
    html: `  <span class="k">return</span> <span class="tok" data-t="ret">Number(r)</span>;`,
  },
  { ln: 8, html: `}` },
];

function traceSurv(input: number) {
  const cards = clampCards(input);
  const k = Math.min(cards, DECK - cards);
  const steps: DbgStep[] = [];
  const history: bigint[] = [];
  let r = 1n;
  let i = 0;
  let inLoop = false;

  const S = (line: number, note: string, x: X & { answer?: number } = {}) => {
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = { cards };
    if (line >= 2) vars["k"] = k;
    if (line >= 3) vars["r"] = big(r);
    if (inLoop) vars["i"] = i;
    const structs =
      line >= 3 ? [{ label: "r after each pass", items: history.map(big), newest: true }] : [];
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? String(x.answer) : undefined,
      frames: [
        {
          title: `combinations(${cards})`,
          vars,
          changed: x.changed ?? [],
          structs,
          ret: x.done ? { value: x.answer } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `Count the ways to pick <b>${cards}</b> cards from ${DECK}, order ignored. The formula <code class='inl'>52! / (${cards}! x ${DECK - cards}!)</code> cancels almost entirely, so this version cancels it first instead of building it.`,
    {
      focus: "arg",
    },
  );
  S(
    2,
    cards > DECK - cards
      ? `Choosing ${cards} cards to keep is the same as choosing ${DECK - cards} to leave out, so <code class='inl'>C(52, ${cards}) = C(52, ${DECK - cards})</code>. Take the smaller side: <b>k = ${k}</b>.`
      : `${cards} is not past half the deck, so it is already the shorter side: <b>k = ${k}</b>. (Past 26 the min would swap in ${DECK} − cards instead.)`,
    { focus: "k", changed: ["k"] },
  );
  history.push(r);
  S(
    3,
    `<code class='inl'>r</code> starts at <b>1n</b>. BigInt, because the product just before each division can pass 2<sup>53</sup> (it reaches about 1.3 x 10<sup>16</sup> at 26 cards).`,
    {
      focus: "init",
      changed: ["r"],
    },
  );
  for (i = 1; i <= k; i++) {
    inLoop = true;
    S(
      4,
      i === 1
        ? `The loop runs <b>k = ${k}</b> times, once per surviving factor. That count is the whole cost: ${k} multiplications and ${k} divisions, against the full-factorial build.`
        : `<code class='inl'>${i} &lt;= ${k}</code>: more survivors to fold in.`,
      { focus: "loop", changed: ["i"], eval: { expr: `${i} <= ${k}`, val: true } },
    );
    const f = DECK - k + i;
    const prod = r * BigInt(f);
    const prev = r;
    r = prod / BigInt(i);
    history.push(r);
    S(
      5,
      i === 1
        ? `Multiply in the first survivor, ${f}, then divide by ${i} at once: ${fmt(prev)} x ${f} / ${i} = <b>${fmt(r)}</b>. Dividing now instead of at the end keeps the number small, and it is exact because r is now <code class='inl'>C(${f}, ${i})</code>, a whole number.`
        : `${fmt(prev)} x ${f} = ${fmt(prod)}, then ÷ ${i} = <b>${fmt(r)}</b>, which is <code class='inl'>C(${f}, ${i})</code>. Each step lands on a binomial, so the division never leaves a remainder${i === k ? `; the last one is C(52, ${k}), the answer` : ""}.`,
      { focus: "step", changed: ["r"] },
    );
  }
  S(
    4,
    k === 0
      ? `<code class='inl'>1 &lt;= 0</code> is false at once: taking the whole deck has no survivors, so the loop never runs and <code class='inl'>r</code> stays 1.`
      : `<code class='inl'>${i} &lt;= ${k}</code> is false: every survivor has been folded in.`,
    { focus: "loop", eval: { expr: `${i} <= ${k}`, val: false } },
  );
  inLoop = false;
  const ops = 2 * k;
  S(
    7,
    `Convert to a Number: it is exact because C(52, ${cards}) is at most C(52, 26) = 495,918,532,948,104, under 2<sup>53</sup>. Return <b>${fmt(Number(r))}</b> after <b>${ops}</b> big-number operations; the full-factorial trace needed ${fmt(bruteRun(cards).ops)} for the same answer.`,
    {
      focus: "ret",
      done: true,
      answer: Number(r),
    },
  );
  return steps;
}

export default {
  n: 89,
  id: "counting-cards",
  title: "Counting Cards",
  dates: ["2025-11-07"],
  statement: `A standard deck of playing cards has 13 unique cards in each suit. Given an integer representing the number of cards to pick from the deck, return the number of unique combinations of cards you can pick. Order does not matter: picking card A then card B is the same as picking card B then card A. <span class="rule">Example: <code class="inl">combinations(52)</code> → <code class="inl">1</code>, and <code class="inl">combinations(2)</code> → <code class="inl">1326</code>.</span>`,
  variants: [
    {
      name: "Build three factorials",
      tone: "brute",
      cost: "~100 big multiplications, 68-digit numerator",
      approach: `Write the formula down and compute it: <code class='inl'>52! / (k! x (52 - k)!)</code>, with a factorial helper called three times. It is right, but it multiplies out 52! just to divide most of it away again: every factor up to the longer denominator factorial is on both sides of the fraction. The red cells are the multiplications that were wasted; the red counter is the bill. The arithmetic must be BigInt, since 52! has 68 digits and a Number is exact only to 2<sup>53</sup>; a plain-Number version passes all six official cases and is still wrong for 19 of the 52 inputs, which the line under the grid reports live. All six official cases pass here, so the grader cannot separate this from the next tab; try <b>50</b>, then <b>10</b>. Cases <b>3</b> (the Number trap) and <b>26</b> (the biggest answer) are ours. Type any k from 1 to ${DECK}.`,
      code: `// Compute 52! / (k! (52-k)!) literally. BigInt: 52! has 68 digits, past Number's exact range.
function factorial(x: number): bigint {
  let r = 1n;
  for (let i = 2; i <= x; i++) r *= BigInt(i);
  return r;
}
function combinations(cards: number): number {
  const top = factorial(52);
  const bottom = factorial(cards) * factorial(52 - cards);
  return Number(top / bottom);   // exact: no C(52, k) exceeds C(52, 26) < 2^53
}`,
      mount: mountBrute,
    },
    {
      name: "Step: factorials",
      tone: "brute",
      cost: "line-by-line",
      approach: `A debugger for the full build. Three <code class='inl'>factorial</code> calls stack on top of <code class='inl'>combinations</code>, and the notes mark each factor of 52! as wasted or surviving, so you watch most of the ~100 multiplications get thrown away. The default case is <b>50</b>, where only 2 factors survive. Any k from 1 to ${DECK} is accepted, so all six official cases (52, 1, 2, 5, 10, 50) are reachable; 3 and 26 are ours. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, { source: SRC_FACT, trace: traceFact, input: stepInput }),
    },
    {
      name: "Multiply the survivors",
      tone: "opt",
      cost: "O(min(k, 52 - k)) big ops",
      approach: `Cancel on paper first. Everything up to the longer denominator factorial appears on both sides, so only <code class='inl'>min(k, 52 - k)</code> factors are left; <code class='inl'>C(n, k) = C(n, n - k)</code> picks the shorter side. Fold them in one at a time, <code class='inl'>r = r * (52 - k + i) / i</code>: after step i, r is exactly <code class='inl'>C(52 - k + i, i)</code>, so every division is exact and the number never grows past ${survRun(26).peak} digits (the chips under the grid show it). It is still BigInt, because the product before a division passes 2<sup>53</sup> at 26 cards. Same answers, same six official cases, a fraction of the work: the blue counter against the red one on <b>50</b> (4 ops against 103) and <b>10</b>. Honestly this is a constant-factor win, since the deck is fixed at 52, and on <b>26</b> symmetry saves nothing. Case <b>52</b> runs the loop zero times.`,
      code: `// Cancel first: only min(k, 52-k) factors survive, and each step stays an exact binomial.
function combinations(cards: number): number {
  const k = Math.min(cards, 52 - cards);   // C(52, k) = C(52, 52 - k)
  let r = 1n;                              // BigInt: r * (52 - k + i) can pass 2^53
  for (let i = 1; i <= k; i++) {
    r = (r * BigInt(52 - k + i)) / BigInt(i);   // r is C(52 - k + i, i), so the division is exact
  }
  return Number(r);
}`,
      mount: mountSurv,
    },
    {
      name: "Step: survivors",
      tone: "opt",
      cost: "line-by-line",
      approach: `The same input as the factorial trace, run the cancelled way. Watch the <b>r after each pass</b> list grow: each entry is a binomial coefficient, which is why the division on line 5 never leaves a remainder. On the default case <b>50</b> the min on line 2 swaps in 2, so the loop runs twice where the factorial trace made ~100 multiplications. Case <b>52</b> skips the loop entirely and case <b>26</b> runs it the full 26 times. Any k from 1 to ${DECK} is accepted, so all six official cases are reachable. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, { source: SRC_SURV, trace: traceSurv, input: stepInput }),
    },
  ],
} satisfies Challenge;
