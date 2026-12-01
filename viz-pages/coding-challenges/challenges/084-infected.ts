// #84 · Infected — double each day, then every 3rd day patch out a fifth, rounded up.
// Three rules, one order, all of them load-bearing:
//   n = 1                              -> day 0 is the starting point, no doubling and no patch
//   for day = 1..days:  n *= 2         -> the spread comes first
//                       if day % 3 == 0:  n -= ceil(n / 5)   -> the patch takes 20% of the DOUBLED count, rounded up
// Ways to go wrong, all silent:
//   - Round the patch the wrong way. Floor already fails the official day 3 (7, not 6). Round-to-nearest is
//     sneakier: it agrees with the ceiling on days 1, 3, 8 and 17, and only the official day 25 catches it.
//     The first day the two part is 18 (63692 against 63693), which is case 7, ours.
//   - Patch before doubling, or start the loop at day 0: 0 % 3 is 0, so day 0 would be "patched" and shave the lone
//     computer to 0.
//   - Look for a closed form. Doubling and "x 0.8" would give 6.4^(days/3), but the ceiling at each patch breaks it:
//     every patch rounds, and the next doubling carries the rounding forward. You have to run the days.
// ONE approach, deliberately. There is no second way to get the count: the ceiling makes each day depend on the
// exact integer before it, so the loop over days IS the solution (CONTRIBUTING Tier 3 §1-§3).
import { el, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

// All 5 official freeCodeCamp cases in the grader's order, then three of ours.
//   1  -> 2        official: the first day, doubling only, no patch yet
//   3  -> 6        official: the first patch, 8 - ceil(1.6) = 6
//   8  -> 152      official: two patches behind it
//   17 -> 39808    official: five patches, and round-to-nearest still agrees with the ceiling
//   25 -> 5217638  official: the first official day where round-to-nearest gets it wrong
//   0  -> 1        ours: the degenerate day, the loop never runs
//   15 -> 9952     ours: the day-15 patch is an exact fifth (12440 / 5 = 2488), so there is nothing to round up
//   18 -> 63692    ours: the first day round-to-nearest (63693) and the ceiling part
const PRESETS = [1, 3, 8, 17, 25, 0, 15, 18];
const OFFICIAL = 5; // PRESETS[0..4] are freeCodeCamp's.
const DEMO_MAX = 45; // 1.1e12 computers: safely inside what a double stores exactly
const TRACE_MAX = 25; // 25 is the largest official day; the trace stays short enough to step through

type Day = { day: number; before: number; patch: number; after: number };
// Run the days. `round` picks how the patch is rounded; the real solution is Math.ceil.
const simulate = (days: number, round: (x: number) => number = Math.ceil) => {
  const log: Day[] = [];
  let n = 1;
  for (let day = 1; day <= days; day++) {
    const before = n * 2;
    const patch = day % 3 === 0 ? round(before / 5) : 0;
    n = before - patch;
    log.push({ day, before, patch, after: n });
  }
  return { n, log };
};
const clamp = (v: number, hi: number) => Math.max(0, Math.min(hi, Math.floor(v) || 0));
const fmt = (v: number) => v.toLocaleString("en-US");

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .inf-row { display:flex; flex-wrap:wrap; gap:6px; margin:10px 0; }
    .inf-d { font:12px var(--mono); padding:5px 8px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); min-width:64px; }
    .inf-d i { display:block; font-style:normal; color:var(--muted); font-size:11px; }
    .inf-d b { color:var(--text); font-size:13px; }
    .inf-d.patch { border-color:var(--accent); }
    .inf-d.patch i { color:var(--accent); }
    .inf-d.up { border-color:var(--warn); }
    .inf-d.up i { color:var(--warn); }
    .inf-d.last { border-color:var(--good); }
    .inf-d.last b { color:var(--good); }
    .inf-r { font:12px var(--mono); padding:5px 10px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); margin-top:6px; }
    .inf-r b { color:var(--text); }
    .inf-r.hot { border-color:var(--danger); color:var(--danger); }
    .inf-r.hot b { color:var(--danger); }
  `,
    ),
  );
}

function mount(host: HTMLElement) {
  ensureStyle();
  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "number";
  inp.min = "0";
  inp.max = String(DEMO_MAX);
  inp.value = "8";
  ctl.append(el("span", "ctl-label", "days ="), inp);
  const pre = el("div", "controls");
  PRESETS.forEach((v, i) => {
    const c = el("button", "chip", String(v));
    c.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    c.addEventListener("click", () => {
      inp.value = String(v);
      render();
    });
    pre.append(c);
  });
  const out = el("div");
  host.append(ctl, pre, out);
  inp.addEventListener("input", render);
  render();

  function render() {
    const days = clamp(Number(inp.value), DEMO_MAX);
    const { n, log } = simulate(days);
    out.innerHTML = "";
    const line = el("div", "result-line");
    line.append(el("span", "badge ok", `infected(${days}) → ${fmt(n)}`));
    out.append(line);

    const row = el("div", "inf-row");
    row.append(el("span", "inf-d" + (days === 0 ? " last" : ""), `<i>day 0</i><b>1</b>`));
    log.forEach((d) => {
      const exact = d.before % 5 === 0;
      const cls = d.patch === 0 ? "" : exact ? " patch" : " up";
      const tag = d.patch === 0 ? `day ${d.day}` : `day ${d.day} · -${fmt(d.patch)}`;
      row.append(
        el(
          "span",
          `inf-d${cls}${d.day === days ? " last" : ""}`,
          `<i>${tag}</i><b>${fmt(d.after)}</b>`,
        ),
      );
    });
    out.append(row);

    const patches = log.filter((d) => d.patch > 0);
    const rounded = patches.filter((d) => d.before % 5 !== 0).length;
    const nearest = simulate(days, Math.round).n;
    const floored = simulate(days, Math.floor).n;
    const bad = nearest !== n || floored !== n;
    out.append(
      el(
        "div",
        `inf-r${bad ? " hot" : ""}`,
        `same days, patch rounded to nearest <b>${fmt(nearest)}</b>${nearest !== n ? " ✗" : ""} · rounded down <b>${fmt(floored)}</b>${floored !== n ? " ✗" : ""} · rounded up <b>${fmt(n)}</b>`,
      ),
    );
    out.append(el("div", "note", noteFor(days, patches.length, rounded, nearest !== n)));
  }
}

// What did THIS input exercise?
function noteFor(days: number, patches: number, rounded: number, roundingMatters: boolean) {
  if (days === 0)
    return "Day 0 is the starting point: one infected computer, and the loop never runs. No doubling has happened yet, and day 0 is not a patch day even though 0 divides by 3.";
  if (patches === 0)
    return `${days} day${days === 1 ? "" : "s"} in, no patch has landed yet: the count has only doubled, so it is 2<sup>${days}</sup>. The first patch arrives on day 3, after that day's doubling.`;
  const bits = [
    `${patches} patch${patches === 1 ? "" : "es"} so far (amber and blue cells), each one applied <i>after</i> that day's doubling and taking a fifth of the doubled count.`,
  ];
  if (rounded < patches)
    bits.push(
      `${patches - rounded} of them hit an exact multiple of 5, so there was nothing to round (blue); ${rounded} needed the ceiling (amber).`,
    );
  else
    bits.push(
      `Every one needed the ceiling: no doubled count was a multiple of 5 (amber), so each patch rounded up.`,
    );
  bits.push(
    roundingMatters
      ? "Rounding to nearest has already drifted on this input: the ceiling matters, and the error compounds because each day doubles the one before."
      : "On this input rounding to nearest happens to agree with the ceiling, so only the other lengths would expose it.",
  );
  return bits.join(" ");
}

// ── STEP — double, test the day, patch ───────────────────────────────────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">infected</span>(<span class="tok" data-t="arg">days</span>) {`,
  },
  { ln: 2, html: `  <span class="k">let</span> <span class="tok" data-t="init">n = 1</span>;` },
  {
    ln: 3,
    html: `  <span class="k">for</span> (<span class="k">let</span> <span class="tok" data-t="forcond">day = 1; day &lt;= days</span>; day++) {`,
  },
  { ln: 4, html: `    <span class="tok" data-t="double">n *= 2</span>;` },
  {
    ln: 5,
    html: `    <span class="k">if</span> (<span class="tok" data-t="third">day % 3 === 0</span>) {`,
  },
  {
    ln: 6,
    html: `      <span class="tok" data-t="patch">n -= Math.<span class="fn">ceil</span>(n / 5)</span>;`,
  },
  { ln: 7, html: `    }` },
  { ln: 8, html: `  }` },
  { ln: 9, html: `  <span class="k">return</span> <span class="tok" data-t="ret">n</span>;` },
  { ln: 10, html: `}` },
];

function trace(input: number) {
  const days = clamp(input, TRACE_MAX);
  const steps: DbgStep[] = [];
  let n = 1;
  let day = 0;
  const hist: string[] = []; // the count at the end of each finished day

  const S = (
    line: number,
    note: string,
    x: {
      focus?: string;
      changed?: string[];
      eval?: { expr: string; val: boolean };
      done?: boolean;
      newest?: boolean;
    } = {},
  ) => {
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = { days };
    if (line >= 2) vars["n"] = fmt(n);
    if (line >= 3 && line <= 8) vars["day"] = day;
    // The history is a struct from `let n = 1` on, and stays for the rest of the call.
    const structs: { label: string; items: string[]; newest?: boolean }[] = [];
    if (line >= 2)
      structs.push({
        label: "count at end of day",
        items: hist.slice(),
        newest: x.newest === true,
      });
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? fmt(n) : undefined,
      frames: [
        {
          title: `infected(${days})`,
          vars,
          changed: x.changed ?? [],
          structs,
          ret: x.done ? { value: fmt(n) } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `Simulate <b>${days}</b> day${days === 1 ? "" : "s"} of the worm. The count after a day depends on the exact integer before it, and the patch rounds, so there is no formula to jump to: the days have to be run in order.`,
    { focus: "arg" },
  );
  hist.push("d0:1");
  S(
    2,
    `Day 0: one computer is infected. <code class='inl'>n</code> holds the count <i>right now</i>, and the loop starts at <b>day = 1</b>, not 0, because day 0 has no spread and must not be a patch day (0 % 3 is 0).`,
    { focus: "init", changed: ["n"], newest: true },
  );
  for (day = 1; day <= days; day++) {
    S(
      3,
      `<b>day = ${day}</b> is within <b>days = ${days}</b>, so another day of spreading has to be applied.`,
      {
        focus: "forcond",
        changed: ["day"],
        eval: { expr: `${day} <= ${days}`, val: true },
      },
    );
    n *= 2;
    S(
      4,
      `The worm spreads first: <b>${fmt(n / 2)}</b> doubles to <b>${fmt(n)}</b>. This happens every day, patch day or not, and before any patch is taken.`,
      { focus: "double", changed: ["n"] },
    );
    const patchDay = day % 3 === 0;
    if (!patchDay) hist.push(`d${day}:${fmt(n)}`); // a no-patch day is over once the test fails
    S(
      5,
      patchDay
        ? `Day ${day} is divisible by 3, so a patch is applied after the spread.`
        : `Day ${day} leaves a remainder of ${day % 3} when divided by 3, so there is no patch today and the day ends here.`,
      { focus: "third", newest: !patchDay, eval: { expr: `${day} % 3 === 0`, val: patchDay } },
    );
    if (patchDay) {
      const before = n;
      const p = Math.ceil(before / 5);
      n -= p;
      hist.push(`d${day}:${fmt(n)}`);
      const exact = before % 5 === 0;
      const nearest = Math.round(before / 5);
      S(
        6,
        `Patch <b>${fmt(before)} / 5 = ${exact ? fmt(p) : (before / 5).toFixed(1)}</b>${exact ? ", exactly a whole number" : `, rounded <i>up</i> to <b>${fmt(p)}</b>`}, and take that many away: <b>${fmt(before)} - ${fmt(p)} = ${fmt(n)}</b>.${
          nearest !== p
            ? ` Rounding to nearest would have patched only ${fmt(nearest)}, leaving ${fmt(p - nearest)} too many, and tomorrow's doubling would double that error.`
            : ""
        } Tomorrow doubles <b>${fmt(n)}</b>, not ${fmt(before)}.`,
        { focus: "patch", changed: ["n"], newest: true },
      );
    }
  }
  S(
    3,
    `<b>day = ${day}</b> is past <b>days = ${days}</b>, so the loop ends. Every day from 1 to ${days} has been spread and, where due, patched, in that order.`,
    { focus: "forcond", eval: { expr: `${day} <= ${days}`, val: false } },
  );
  S(
    9,
    `<b>Return</b> <b>${fmt(n)}</b>: the count after ${days} day${days === 1 ? "" : "s"}${days >= 3 ? ` and ${Math.floor(days / 3)} patch${days >= 6 ? "es" : ""}` : ""}.`,
    { focus: "ret", done: true },
  );
  return steps;
}

export default {
  n: 84,
  id: "infected",
  title: "Infected",
  dates: ["2025-11-02"],
  statement: `A worm is released on day 0 and infects one computer. Each following day the number of infected computers <b>doubles</b>. Every <b>3rd day</b>, after that day's spread, a patch removes <b>20%</b> of the infected computers, with the number of patched computers <b>rounded up</b> to a whole number. Given the number of days that have passed, return how many computers are infected. <span class="rule">Example: <code class="inl">infected(3)</code> → <code class="inl">6</code>: day 3 doubles 4 to 8, the patch takes 20% of 8 = 1.6, rounded up to 2, and 8 - 2 = 6.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(days)",
      approach: `Start at one computer and run the days in order: double, then on every third day subtract <code class='inl'>Math.ceil(n / 5)</code>. A fifth is 20%, and the ceiling is the rounding the statement asks for. The order matters because tomorrow's doubling starts from the <i>patched</i> count. The red line under the days re-runs the same input with the patch rounded to nearest and rounded down: floor already fails the official day 3, but round-to-nearest agrees with the ceiling on days 1, 3, 8 and 17 and is only caught by 25. Case <b>18</b> (ours) is where it first drifts, <b>15</b> (ours) is a patch that is an exact fifth, and <b>0</b> (ours) never enters the loop. 1, 3, 8, 17 and 25 are freeCodeCamp's; type any day up to ${DEMO_MAX}.`,
      code: `// Double every day; on every 3rd day remove a fifth of the doubled count, rounded up.
function infected(days: number): number {
  let n = 1; // day 0
  for (let day = 1; day <= days; day++) {
    n *= 2;
    if (day % 3 === 0) {
      n -= Math.ceil(n / 5); // 20% patched, rounded up, taken after the spread
    }
  }
  return n;
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `Each day is three or four steps: test the day, double, check for a multiple of 3, and on those days patch. The history panel records the count at the end of each day. Start on <b>8</b>: two patches, both rounding up (8 / 5 = 1.6 on day 3, 48 / 5 = 9.6 on day 6). Then try <b>18</b> (ours) to see the line-6 note point out where rounding to nearest would have drifted, <b>15</b> (ours) for a patch with nothing to round, and <b>0</b> (ours) for a loop that never runs. 1, 3, 8, 17 and 25 are freeCodeCamp's; the box accepts 0 to ${TRACE_MAX}. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            label: "days =",
            value: 8,
            min: 0,
            max: TRACE_MAX,
            presets: PRESETS.filter((v) => v <= TRACE_MAX),
            hint: `0-${TRACE_MAX}; 1, 3, 8, 17, 25 official`,
          },
        }),
    },
  ],
} satisfies Challenge;
