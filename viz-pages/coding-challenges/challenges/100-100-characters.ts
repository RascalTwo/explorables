// #100 · 100 Characters — append copies until 100 or more, then slice at exactly 100.
// Appending whole copies overshoots whenever the length does not divide 100, so the last step is a slice:
//   result += chars  while result.length < 100    -> "One hundred " (12 chars) needs 9 copies = 108
//   result.slice(0, 100)                          -> drops the 8 extra, ending mid-word on "One "
// The cut may land inside the last copy (cases 1 to 3), on its edge ("ab" is exactly 50 copies, case 5, ours), or
// not need a copy at all: a string already over 100 characters is sliced after one pass (case 6, ours).
// The one input the examples never send is the empty string: it never grows, so the loop would never end.
// The official tests are all non-empty, and so are the cases here.
// ONE approach, deliberately. chars.repeat(Math.ceil(100 / chars.length)).slice(0, 100) and indexing
// chars[i % chars.length] for i in 0..99 are the same fill-then-cut idea in different spellings, all about 100
// characters of work; there is no wasteful act to name and nothing on screen to watch differ
// (CONTRIBUTING Tier 3 §1-§3).
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

const TARGET = 100;
// The 4 official freeCodeCamp cases in the grader's order, then two of ours.
//   1 "One hundred "      12 characters: 9 copies = 108, the last 8 are trimmed
//   2 "freeCodeCamp "      13 characters: 8 copies = 104, the cut lands inside the last "freeCodeCamp"
//   3 "daily challenges "  17 characters: 6 copies = 102, only 2 trimmed
//   4 "!"                  1 character: 100 copies, nothing trimmed (the longest loop)
//   5 "ab"                ours: 2 divides 100, so 50 copies land exactly on 100 and the slice removes nothing
//   6 120 digits          ours: already over 100, so one copy is appended and 20 characters are cut
const LONG = "0123456789".repeat(12);
const CASES: { s: string; want?: string }[] = [
  {
    s: "One hundred ",
    want: "One hundred One hundred One hundred One hundred One hundred One hundred One hundred One hundred One ",
  },
  {
    s: "freeCodeCamp ",
    want: "freeCodeCamp freeCodeCamp freeCodeCamp freeCodeCamp freeCodeCamp freeCodeCamp freeCodeCamp freeCodeC",
  },
  {
    s: "daily challenges ",
    want: "daily challenges daily challenges daily challenges daily challenges daily challenges daily challenge",
  },
  {
    s: "!",
    want: "!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!",
  },
  { s: "ab" },
  { s: LONG },
];
const OFFICIAL = 4; // CASES[0..3] are freeCodeCamp's; the rest are ours.

const q = (s: string) => JSON.stringify(s);
const oneHundred = (s: string) => {
  let r = "";
  while (s.length > 0 && r.length < TARGET) r += s;
  return r.slice(0, TARGET);
};
const copiesFor = (s: string) => Math.ceil(TARGET / s.length);
// A long string in the state panel: its start, then how long it is.
const shown = (s: string) => (s.length <= 24 ? q(s) : `${q(s.slice(0, 16))}… (${s.length} chars)`);

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .hc-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .hc-grid { display:grid; grid-template-columns:repeat(10, 24px); gap:2px; align-self:flex-start; }
    .hc-grid i { width:24px; height:24px; display:flex; align-items:center; justify-content:center; font:700 13px var(--mono); font-style:normal; border-radius:4px; border:1px solid var(--border); background:var(--panel-2); color:var(--text); }
    .hc-grid i.b { background:color-mix(in srgb, var(--accent) 22%, var(--panel-2)); }
    .hc-grid i.sp { color:var(--muted); font-weight:400; }
    .hc-cut { font:13px var(--mono); padding:6px 10px; border-radius:7px; border:1px dashed var(--danger); color:var(--danger); text-decoration:line-through; word-break:break-all; align-self:flex-start; max-width:100%; }
    .hc-cap { font:12px var(--mono); color:var(--muted); }
    .hc-cap b { color:var(--text); }
  `,
    ),
  );
}

// ── DEMO ─────────────────────────────────────────────────────────────────────
function mount(host: HTMLElement) {
  ensureStyle();
  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "text";
  inp.value = CASES[1]?.s ?? "";
  inp.maxLength = 300;
  inp.style.width = "360px";
  ctl.append(el("span", "ctl-label", "chars ="), inp, el("span", "muted", "up to 300 characters"));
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
    out.innerHTML = "";
    if (s === "") {
      const line = el("div", "result-line");
      line.append(
        el("span", "badge no", "needs at least one character"),
        el("span", "more", "an empty string never grows, so there is nothing to repeat"),
      );
      out.append(line);
      return;
    }
    const r = oneHundred(s);
    const idx = CASES.findIndex((cs) => cs.s === s);
    const want = idx >= 0 && idx < OFFICIAL ? CASES[idx]?.want : undefined;
    const copies = copiesFor(s);
    const built = s.length * copies;
    const cut = built - TARGET;
    const wrap = el("div", "hc-wrap");
    const line = el("div", "result-line");
    line.append(
      el(
        "span",
        `badge ${want === undefined || want === r ? "ok" : "no"}`,
        `oneHundred(${esc(q(s))}) → ${r.length} characters`,
      ),
    );
    if (want !== undefined)
      line.append(el("span", "more", "matches freeCodeCamp's expected output"));
    wrap.append(line);

    const grid = el("div", "hc-grid");
    for (let i = 0; i < TARGET; i++) {
      const c = r.charAt(i);
      grid.append(
        el(
          "i",
          `${Math.floor(i / s.length) % 2 === 1 ? "b" : ""}${c === " " ? " sp" : ""}`,
          c === " " ? "·" : esc(c),
        ),
      );
    }
    wrap.append(
      grid,
      el(
        "div",
        "hc-cap",
        `${s.length} character${s.length === 1 ? "" : "s"} per copy: <b>${copies}</b> cop${copies === 1 ? "y" : "ies"} reach <b>${built}</b>${cut > 0 ? `, so <b>${cut}</b> are cut` : `, exactly ${TARGET}, so nothing is cut`}. Shading alternates with each copy.`,
      ),
    );
    if (cut > 0) wrap.append(el("div", "hc-cut", esc(s.repeat(copies).slice(TARGET))));
    wrap.append(el("div", "note", noteFor(s, copies, cut)));
    out.append(wrap);
  }
}

// What did THIS input exercise?
function noteFor(s: string, copies: number, cut: number) {
  if (s.length > TARGET)
    return `This string is already ${s.length} characters, past ${TARGET}. One pass of the loop appends it, the length is no longer under ${TARGET}, and the slice drops the other ${cut}.`;
  if (cut === 0)
    return `${s.length} divides ${TARGET}, so ${copies} whole copies land exactly on ${TARGET} and <code class='inl'>slice(0, ${TARGET})</code> removes nothing. It is still needed: it is what makes every other length work.`;
  const last = s.length - cut;
  return `${copies} copies are ${s.length * copies} characters. The loop only checks the length <b>between</b> copies, so it cannot stop mid-copy; the slice cuts the last one after ${last} of its ${s.length} characters.`;
}

// ── STEP — append until long enough, then slice ──────────────────────────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">oneHundred</span>(<span class="tok" data-t="arg">chars</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">let</span> <span class="tok" data-t="init">result = <span class="st">""</span></span>;`,
  },
  {
    ln: 3,
    html: `  <span class="k">while</span> (<span class="tok" data-t="cond">result.length &lt; 100</span>) {`,
  },
  { ln: 4, html: `    <span class="tok" data-t="add">result += chars</span>;` },
  { ln: 5, html: `  }` },
  {
    ln: 6,
    html: `  <span class="k">return</span> <span class="tok" data-t="ret">result.<span class="fn">slice</span>(0, 100)</span>;`,
  },
  { ln: 7, html: `}` },
];

function trace(idx: number): DbgStep[] {
  const s = CASES[Math.max(1, Math.min(CASES.length, idx)) - 1]?.s ?? "";
  const copies = copiesFor(s);
  const answer = oneHundred(s);
  const steps: DbgStep[] = [];
  const title = `oneHundred(${shown(s)})`;

  const S = (
    line: number,
    note: string,
    x: {
      focus?: string;
      changed?: string[];
      eval?: { expr: string; val: boolean };
      done?: boolean;
      built?: number; // copies appended so far
    } = {},
  ) => {
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = { chars: shown(s) };
    if (line >= 2 && line <= 5) vars["result"] = shown(s.repeat(x.built ?? 0));
    if (line >= 6) vars["result"] = shown(s.repeat(copies));
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? q(answer) : undefined,
      frames: [
        {
          title,
          vars,
          changed: x.changed ?? [],
          structs: [],
          ret: x.done ? { value: shown(answer) } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `A string of ${s.length} character${s.length === 1 ? "" : "s"} comes in, and the answer must be <b>exactly ${TARGET}</b>. Whole copies only reach ${TARGET} when the length divides it, so the plan is: add copies until there are at least ${TARGET}, then cut.`,
    { focus: "arg" },
  );
  S(
    2,
    `Start from the empty string; it grows by one whole copy of <code class='inl'>chars</code> per pass.`,
    {
      focus: "init",
      changed: ["result"],
      built: 0,
    },
  );

  const SHOW_HEAD = 3;
  const SHOW_TAIL = 2;
  const elide = copies > SHOW_HEAD + SHOW_TAIL + 1;
  const pass = (k: number) => {
    const before = s.length * (k - 1);
    S(3, `<b>result.length = ${before}</b>, still under ${TARGET}, so another copy is needed.`, {
      focus: "cond",
      built: k - 1,
      eval: { expr: `${before} < ${TARGET}`, val: true },
    });
    S(4, `Append copy ${k}: the length goes to <b>${s.length * k}</b>.`, {
      focus: "add",
      changed: ["result"],
      built: k,
    });
  };
  if (!elide) for (let k = 1; k <= copies; k++) pass(k);
  else {
    for (let k = 1; k <= SHOW_HEAD; k++) pass(k);
    const from = SHOW_HEAD + 1;
    const to = copies - SHOW_TAIL;
    S(
      4,
      `Copies <b>${from} to ${to}</b> run the same two lines: <b>${to - from + 1}</b> more passes, omitted so the trace stays readable. The length is <b>${s.length * to}</b>.`,
      { focus: "add", changed: ["result"], built: to },
    );
    for (let k = copies - SHOW_TAIL + 1; k <= copies; k++) pass(k);
  }
  const built = s.length * copies;
  S(
    3,
    `<b>result.length = ${built}</b>, no longer under ${TARGET}, so the loop ends after ${copies} cop${copies === 1 ? "y" : "ies"}. The length was only checked between copies, so it can land past ${TARGET}.`,
    { focus: "cond", built: copies, eval: { expr: `${built} < ${TARGET}`, val: false } },
  );
  S(
    6,
    built === TARGET
      ? `<b>${built}</b> is exactly ${TARGET}, so the slice keeps everything. It is still the line that makes every other length work.`
      : `${built} is ${built - TARGET} too many, so <code class='inl'>slice(0, ${TARGET})</code> keeps the first ${TARGET} and drops the rest of the last copy. The result is <b>${TARGET}</b> characters.`,
    { focus: "ret", done: true },
  );
  return steps;
}

export default {
  n: 100,
  id: "100-characters",
  title: "100 Characters",
  dates: ["2025-11-18"],
  statement: `Welcome to the 100th Daily Coding Challenge! Given a string, repeat its characters until the result is exactly <b>100</b> characters long. If your repetitions go over 100 characters, trim the extra so it's exactly 100. <span class="rule">Example: <code class="inl">oneHundred("!")</code> → a string of 100 exclamation marks, and <code class="inl">oneHundred("freeCodeCamp ")</code> ends mid-word, on <code class="inl">freeCodeC</code>.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(1) — 100 characters",
      approach: `Append the string until the result is at least 100 characters long, then <code class='inl'>slice(0, 100)</code>. The loop can only stop <em>between</em> copies, so it overshoots whenever the length does not divide 100, and the slice trims the last copy. Cases 1 to 3 cut mid-copy, case 4 (<code class='inl'>"!"</code>) needs the full 100 copies and cuts nothing, and the two of ours are the edges: <code class='inl'>"ab"</code> lands exactly on 100, and a 120-character string needs one pass and a 20-character cut. The grid shows the 100 characters, shading each copy, with the trimmed tail struck out underneath. Type your own string (an empty one has nothing to repeat); 1 to 4 are freeCodeCamp's.`,
      code: `// Append whole copies until there are at least 100 characters, then cut at exactly 100.
function oneHundred(chars: string): string {
  let result = "";
  while (result.length < 100) {
    result += chars;
  }
  return result.slice(0, 100);
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `Two steps per copy: the length check, then the append. On a long loop the trace shows the first three passes and the last two, and one step stands for the rest. Start on <b>case 1</b> and watch 9 copies make 108 before the slice trims 8. <b>Case 4</b> is the 100-copy extreme, <b>case 5</b> (ours) ends on exactly 100, and <b>case 6</b> (ours) stops after one pass. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            label: "case =",
            value: 1,
            min: 1,
            max: CASES.length,
            presets: CASES.map((_, i) => i + 1),
            hint: `1-${CASES.length}: 1-${OFFICIAL} official, ${CASES.length - OFFICIAL} ours`,
          },
        }),
    },
  ],
} satisfies Challenge;
