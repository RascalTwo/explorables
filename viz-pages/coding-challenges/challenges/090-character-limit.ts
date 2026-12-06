// #90 · Character Limit — test the length against 40, then 80; both limits are inclusive.
// "Fits within a 40-character limit" means length <= 40, so a message of exactly 40 is short and exactly 80 is long.
// The official messages are 11, 58 and 98 characters long, nowhere near an edge, so a strict < passes all three
// tests and then misreads the two lengths the limits are named after. Cases 4 and 5 (ours) sit on those edges.
// The order of the tests does the rest: the 40 check goes first, so by the time the 80 check runs the message is
// already known to be over 40 and "long" needs no lower bound of its own.
// ONE approach, deliberately. A lookup over [[40, "short post"], [80, "long post"]] is the same two comparisons
// moved into data: same answer, same two steps at most, nothing on screen to watch differ (CONTRIBUTING Tier 3 §1-§3).
// The strict-< version is NOT a variant: it is a bug the grader misses, shown only as the red line in the demo.
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

// The 3 official freeCodeCamp cases in the grader's order, then two of ours.
//   1 "Hello world"                    11 characters, far under 40: the first test passes
//   2 "This is a longer message ..."   58 characters: fails the 40 test, passes the 80 test
//   3 "This message is too long ..."   98 characters: fails both, so "invalid post"
//   4 a 40-character ruler             ours: exactly on the first limit, still "short post"
//   5 an 80-character ruler            ours: exactly on the second limit, still "long post"
// The rulers repeat 0123456789, so the last digit before the end tells you the length by eye.
const CASES: { s: string; want?: string }[] = [
  { s: "Hello world", want: "short post" },
  { s: "This is a longer message but still under eighty characters.", want: "long post" },
  {
    s: "This message is too long to fit into either of the character limits for a social media post.",
    want: "invalid post",
  },
  { s: "0123456789".repeat(4) },
  { s: "0123456789".repeat(8) },
];
const OFFICIAL = 3; // CASES[0..2] are freeCodeCamp's; the rest are ours.

const canPost = (m: string) =>
  m.length <= 40 ? "short post" : m.length <= 80 ? "long post" : "invalid post";
// The tempting shortcut: a strict < at both limits.
const strict = (m: string) =>
  m.length < 40 ? "short post" : m.length < 80 ? "long post" : "invalid post";
const brief = (s: string) => JSON.stringify(s.length > 36 ? s.slice(0, 36) + "…" : s);

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .chl-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .chl-bar { position:relative; height:14px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); margin:14px 0 18px; }
    .chl-fill { height:100%; border-radius:6px; }
    .chl-fill.short { background:var(--good); }
    .chl-fill.long { background:var(--accent); }
    .chl-fill.invalid { background:var(--danger); }
    .chl-tick { position:absolute; top:-5px; bottom:-5px; width:0; border-left:2px dashed var(--muted); }
    .chl-tick b { position:absolute; top:100%; left:-1em; width:2em; text-align:center; font:700 11px var(--mono); color:var(--muted); }
    .chl-len { font:12.5px var(--mono); color:var(--muted); }
    .chl-len b { color:var(--text); }
    .chl-r { font:12px var(--mono); padding:5px 10px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); align-self:flex-start; }
    .chl-r.hot { border-color:var(--danger); color:var(--danger); }
    .chl-r b { color:var(--text); }
    .chl-r.hot b { color:var(--danger); }
  `,
    ),
  );
}

function mount(host: HTMLElement) {
  ensureStyle();
  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "text";
  inp.value = CASES[1]?.s ?? "";
  inp.style.width = "560px";
  ctl.append(el("span", "ctl-label", "message ="), inp);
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
    const m = inp.value;
    const verdict = canPost(m);
    out.innerHTML = "";
    const idx = CASES.findIndex((cs) => cs.s === m);
    const want = idx >= 0 && idx < OFFICIAL ? CASES[idx]?.want : undefined;
    const wrap = el("div", "chl-wrap");

    const line = el("div", "result-line");
    line.append(
      el(
        "span",
        `badge ${want === undefined || want === verdict ? "ok" : "no"}`,
        `canPost(${esc(brief(m))}) → "${verdict}"`,
      ),
    );
    if (want !== undefined)
      line.append(el("span", "more", "matches freeCodeCamp's expected output"));
    wrap.append(line);

    const kind = verdict.split(" ")[0];
    wrap.append(
      el(
        "div",
        null,
        `<div class="chl-bar"><div class="chl-fill ${kind}" style="width:${Math.min(m.length, 100)}%"></div><i class="chl-tick" style="left:40%"><b>40</b></i><i class="chl-tick" style="left:80%"><b>80</b></i></div><div class="chl-len">length <b>${m.length}</b> (bar is 0 to 100 characters)</div>`,
      ),
    );

    const bad = strict(m);
    const hot = bad !== verdict;
    wrap.append(
      el(
        "div",
        `chl-r${hot ? " hot" : ""}`,
        `with &lt; instead of &lt;= <b>"${bad}"</b>${hot ? " ✗" : ""}`,
      ),
    );
    wrap.append(el("div", "note", noteFor(m, verdict)));
    out.append(wrap);
  }
}

// What did THIS input exercise?
function noteFor(m: string, verdict: string) {
  const n = m.length;
  const bits: string[] = [];
  if (verdict === "short post")
    bits.push(
      `<b>${n}</b> is at most 40, so the first test passes and the 80 test is never looked at.`,
    );
  else if (verdict === "long post")
    bits.push(
      `<b>${n}</b> is over 40, so the first test fails, but it is at most 80, so the second passes. It needs no lower bound of its own: the first test already ruled out everything up to 40.`,
    );
  else
    bits.push(
      `<b>${n}</b> is over 40 and over 80, so both tests fail and the fall-through is the answer.`,
    );
  if (n === 40 || n === 80)
    bits.push(
      `Exactly <b>${n}</b> is on the limit, and a message that <i>fits within</i> a limit may be exactly that long, so it counts. A strict <code class='inl'>&lt;</code> would push it into the next bucket.`,
    );
  if (Array.from(m).length !== n)
    bits.push(
      `Some characters here (an emoji, say) take two UTF-16 units, so <code class='inl'>.length</code> counts them twice: ${Array.from(m).length} visible characters, length ${n}. The challenge's tests are plain ASCII, where the two agree.`,
    );
  return bits.join(" ");
}

// ── STEP — two comparisons, shortest limit first ─────────────────────────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">canPost</span>(<span class="tok" data-t="arg">message</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> <span class="tok" data-t="len">len</span> = message.length;`,
  },
  {
    ln: 3,
    html: `  <span class="k">if</span> (<span class="tok" data-t="c40">len &lt;= <span class="st">40</span></span>) <span class="k">return</span> <span class="tok" data-t="short"><span class="st">"short post"</span></span>;`,
  },
  {
    ln: 4,
    html: `  <span class="k">if</span> (<span class="tok" data-t="c80">len &lt;= <span class="st">80</span></span>) <span class="k">return</span> <span class="tok" data-t="long"><span class="st">"long post"</span></span>;`,
  },
  {
    ln: 5,
    html: `  <span class="k">return</span> <span class="tok" data-t="invalid"><span class="st">"invalid post"</span></span>;`,
  },
  { ln: 6, html: `}` },
];

function trace(idx: number) {
  const cs = CASES[Math.max(1, Math.min(CASES.length, idx)) - 1];
  if (!cs) throw new Error("no case");
  const m = cs.s;
  const len = m.length;
  const verdict = canPost(m);
  const steps: DbgStep[] = [];

  const S = (
    line: number,
    note: string,
    x: {
      focus?: string;
      changed?: string[];
      eval?: { expr: string; val: boolean };
      done?: boolean;
    } = {},
  ) => {
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = { message: brief(m) };
    if (line >= 2) vars["len"] = len;
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? `"${verdict}"` : undefined,
      frames: [
        {
          title: `canPost(${brief(m)})`,
          vars,
          changed: x.changed ?? [],
          ret: x.done ? { value: `"${verdict}"` } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `A message of ${len} character${len === 1 ? "" : "s"} comes in. Three answers are possible, and the limits (40 and 80) decide which one.`,
    { focus: "arg" },
  );
  S(2, `Read the length once, <b>${len}</b>, so both tests below compare the same number.`, {
    focus: "len",
    changed: ["len"],
  });
  const short = len <= 40;
  S(
    3,
    short
      ? `<b>${len} &lt;= 40</b> is true. A message that fits <i>within</i> 40 characters may be exactly 40 long${len === 40 ? ", and this one is" : ""}, so the comparison is <code class='inl'>&lt;=</code>, not <code class='inl'>&lt;</code>. Return at once; the 80 test never runs.`
      : `<b>${len} &lt;= 40</b> is false: the message is over the short limit${len === 41 ? " by one" : ""}. Fall through to the next test.`,
    {
      focus: short ? "short" : "c40",
      eval: { expr: `${len} <= 40`, val: short },
      ...(short ? { done: true } : {}),
    },
  );
  if (short) return steps;
  const long = len <= 80;
  S(
    4,
    long
      ? `<b>${len} &lt;= 80</b> is true. There is no lower bound to write: reaching this line already means the length is above 40, because line 3 returned for everything at or below it${len === 80 ? ". Exactly 80 still fits" : ""}. Return "long post".`
      : `<b>${len} &lt;= 80</b> is false: the message is over both limits.`,
    {
      focus: long ? "long" : "c80",
      eval: { expr: `${len} <= 80`, val: long },
      ...(long ? { done: true } : {}),
    },
  );
  if (long) return steps;
  S(
    5,
    `Neither limit holds, so there is nothing left to test: <b>"invalid post"</b> is the fall-through, not a third comparison.`,
    { focus: "invalid", done: true },
  );
  return steps;
}

export default {
  n: 90,
  id: "character-limit",
  title: "Character Limit",
  dates: ["2025-11-08"],
  statement: `Given a string, decide whether it fits in a social media post. Return <code class="inl">"short post"</code> if it fits within a 40-character limit, <code class="inl">"long post"</code> if it is over 40 characters but fits within an 80-character limit, and <code class="inl">"invalid post"</code> if it is too long for either. <span class="rule">Example: <code class="inl">canPost("Hello world")</code> → <code class="inl">"short post"</code>.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(1)",
      approach: `Read <code class='inl'>message.length</code> and compare it to 40, then to 80. Both limits are inclusive (<i>fits within</i>), so the tests are <code class='inl'>&lt;=</code>. The 40 test comes first, so the 80 test needs no lower bound. The red line under the gauge scores a strict <code class='inl'>&lt;</code> on the same message: it passes all three official cases, because their lengths (11, 58, 98) are nowhere near an edge, and only cases <b>4</b> and <b>5</b> (ours, exactly 40 and exactly 80 characters) catch it. Type your own message or pick a case; 1 to ${OFFICIAL} are freeCodeCamp's.`,
      code: `// Shortest limit first; both limits are inclusive.
function canPost(message: string): string {
  const len = message.length;
  if (len <= 40) return "short post";
  if (len <= 80) return "long post";
  return "invalid post";
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `Read the length once, then at most two comparisons. Start on <b>case 2</b>: 58 fails the 40 test and passes the 80 test. <b>Case 1</b> returns on line 3 and never reaches line 4, <b>case 3</b> falls all the way through to line 5, and <b>cases 4 and 5</b> (ours) stop exactly on a limit and still pass it. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            label: "case =",
            value: 2,
            min: 1,
            max: CASES.length,
            presets: CASES.map((_, i) => i + 1),
            hint: `1-${CASES.length}: 1-${OFFICIAL} official, ${CASES.length - OFFICIAL} ours`,
          },
        }),
    },
  ],
} satisfies Challenge;
