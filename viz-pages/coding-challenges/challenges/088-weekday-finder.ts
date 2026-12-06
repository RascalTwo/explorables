// #88 · Weekday Finder — the date alone fixes the weekday; the trap is letting the clock in.
// The prompt says "ignore time zones", and the one-liner everybody reaches for is exactly where they sneak in:
//   - new Date("2025-11-06") parses a date-only string as midnight UTC, but .getDay() reads it in LOCAL time.
//     West of Greenwich that instant is the evening before, so the answer is one weekday early. The library
//     call can be made right (Date.UTC + getUTCDay), and then it is correct but teaches nothing, so it is not a tab.
//   - new Date(y, m - 1, d) avoids the UTC parse but maps years 0 to 99 onto 1900 to 1999, so "0001-01-01" is wrong.
// So this module does the calendar arithmetic itself, with proleptic Gregorian rules (the grader's 1111-11-11 is
// a Saturday only if the Gregorian calendar is extended backwards past its 1582 start). Anchor: 0001-01-01, a Monday.
// Two approaches, each paired with its own line-by-line step-through debugger:
//   • BRUTE — walk the calendar from the anchor: add 365 or 366 for every year before this one, then the length of
//             every month before this one, then the day. The wasteful act is asking "is this year a leap year?"
//             once per year, 2,344 times for 2345, to learn something that is a single count.
//   • OPT   — count instead of walk: p whole years hold 365 p days plus floor(p/4) − floor(p/100) + floor(p/400)
//             leap days. Same total, found by three divisions. A month lookup table and the day finish it.
// These are different mental models (enumerate the years vs. count the leap days), not one loop with a line changed.
// Honest size of the win: the walk costs one pass per year, so the gap grows with the year, but a four-digit
// year caps it near 10,000 passes. That is a visible ~470x on the official 2345 case, not an asymptotic problem
// at this input size. It also reverses at the bottom: 0001-01-01 is zero passes for the walk against the formula's
// five fixed operations.
// Both pass all 5 official tests, so the official set never tells them apart; the cost gap is ours to show.
// Flip the Approach toggle on 2345-10-01 to see 2,353 passes against 5 for the same Monday.
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";
import { must } from "@viz/kit";

// Demo input: any date from 0001-01-01 to 9999-12-31, written YYYY-MM-DD.
//   2025-11-06, 1999-12-31, 1111-11-11, 2112-12-21, 2345-10-01   the 5 official freeCodeCamp cases, in the grader's order
//   2024-02-29   ours: a leap day, the only date that needs February to have 29 days
//   2100-03-01   ours: 2100 is divisible by 4 but not by 400, so it is NOT a leap year; "every 4th year" is a day off
//   0001-01-01   ours: the anchor itself. The walk does nothing, and new Date(y, m - 1, d) lands in 1901
// The step-throughs keep all eight: the walk elides the middle of a long year loop (see traceWalk).
const CASES = [
  "2025-11-06",
  "1999-12-31",
  "1111-11-11",
  "2112-12-21",
  "2345-10-01",
  "2024-02-29",
  "2100-03-01",
  "0001-01-01",
];
const OFFICIAL = 5; // CASES[0..4] are freeCodeCamp's; the rest are ours.
const WANT: Record<string, string> = {
  "2025-11-06": "Thursday",
  "1999-12-31": "Friday",
  "1111-11-11": "Saturday",
  "2112-12-21": "Wednesday",
  "2345-10-01": "Monday",
};

// Monday first, because the anchor 0001-01-01 is day 0 and was a Monday.
const NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTH_LEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const CUM = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]; // days before the 1st of each month, non-leap
const isLeap = (y: number) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
const daysIn = (mo: number, y: number) => (mo === 2 && isLeap(y) ? 29 : must(MONTH_LEN[mo - 1]));
const FORMULA_OPS = 5; // three divisions for the leap count, one table lookup, one leap test for the month offset
const fmt = (n: number) => n.toLocaleString("en-US");

interface Ymd {
  y: number;
  m: number;
  d: number;
}
// Strict YYYY-MM-DD, year 1 to 9999, a day that exists in that month.
function parseDate(s: string): Ymd | null {
  const g = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(s.trim());
  if (!g) return null;
  const y = Number(g[1]);
  const m = Number(g[2]);
  const d = Number(g[3]);
  if (y < 1 || m < 1 || m > 12 || d < 1 || d > daysIn(m, y)) return null;
  return { y, m, d };
}

interface Walk {
  days: number;
  name: string;
  yearPasses: number;
  monthPasses: number;
}
function walk({ y, m, d }: Ymd): Walk {
  let days = 0;
  for (let yr = 1; yr < y; yr++) days += isLeap(yr) ? 366 : 365;
  for (let mo = 1; mo < m; mo++) days += daysIn(mo, y);
  days += d - 1;
  return { days, name: must(NAMES[days % 7]), yearPasses: y - 1, monthPasses: m - 1 };
}

interface Count {
  p: number;
  q4: number;
  q100: number;
  q400: number;
  leaps: number;
  toJan1: number;
  monthOff: number;
  bump: number;
  days: number;
  name: string;
}
function count({ y, m, d }: Ymd): Count {
  const p = y - 1;
  const q4 = Math.floor(p / 4);
  const q100 = Math.floor(p / 100);
  const q400 = Math.floor(p / 400);
  const leaps = q4 - q100 + q400;
  const toJan1 = 365 * p + leaps;
  const bump = m > 2 && isLeap(y) ? 1 : 0;
  const monthOff = must(CUM[m - 1]) + bump;
  const days = toJan1 + monthOff + d - 1;
  return { p, q4, q100, q400, leaps, toJan1, monthOff, bump, days, name: must(NAMES[days % 7]) };
}

const prevDay = (name: string) => must(NAMES[(NAMES.indexOf(name) + 6) % 7]);

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .wkf-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .wkf-bar { height:10px; border-radius:5px; background:var(--panel-2); border:1px solid var(--border); overflow:hidden; }
    .wkf-bar i { display:block; height:100%; background:var(--danger); }
    .wkf-cap { font:12px var(--mono); color:var(--muted); }
    .wkf-cap b { color:var(--text); }
    .wkf-tab { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:4px 16px; font:13px var(--mono); padding:8px 12px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); }
    .wkf-tab .k { color:var(--muted); }
    .wkf-tab .v { color:var(--text); text-align:right; }
    .wkf-tab .v.hit { color:var(--accent); font-weight:700; }
    .wkf-r { font:12px var(--mono); padding:5px 10px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); align-self:flex-start; }
    .wkf-r.hot { border-color:var(--danger); color:var(--danger); }
    .wkf-r b { color:var(--text); }
    .wkf-r.hot b { color:var(--danger); }
  `,
    ),
  );
}

// Text field + a chip per case; `render` receives the raw text and fills `out`.
function controls(host: HTMLElement, render: (s: string, out: HTMLElement) => void) {
  ensureStyle();
  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "text";
  inp.value = must(CASES[4]);
  inp.style.width = "140px";
  inp.maxLength = 10;
  ctl.append(
    el("span", "ctl-label", "date ="),
    inp,
    el("span", "muted", "YYYY-MM-DD, year 0001 to 9999"),
  );
  const pre = el("div", "controls");
  CASES.forEach((v, i) => {
    const c = el("button", "chip", v);
    c.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    c.addEventListener("click", () => {
      inp.value = v;
      go();
    });
    pre.append(c);
  });
  const out = el("div");
  host.append(ctl, pre, out);
  inp.addEventListener("input", go);
  go();
  function go() {
    out.innerHTML = "";
    render(inp.value, out);
  }
}

function resultLine(s: string, name: string) {
  const want = WANT[s.trim()];
  const line = el("div", "result-line");
  line.append(
    el(
      "span",
      `badge ${want === undefined || want === name ? "ok" : "no"}`,
      `getWeekday("${esc(s.trim())}") → ${name}`,
    ),
  );
  if (want !== undefined) line.append(el("span", "more", "matches freeCodeCamp's expected output"));
  return line;
}

// What the one-liner gets wrong: the weekday of the instant "midnight UTC" as read in a zone west of Greenwich.
function trapRow({ y }: Ymd, s: string, name: string) {
  const bits = [
    `<code class='inl'>new Date("${esc(s.trim())}").getDay()</code> parses midnight <b>UTC</b> but reads it in <b>local</b> time. In New York (UTC−5) that instant is 7 pm the day before: it answers <b>${prevDay(name)}</b> ✗`,
  ];
  if (y < 100)
    bits.push(
      `<code class='inl'>new Date(${y}, 0, 1)</code> avoids that but treats years 0 to 99 as <b>19${String(y).padStart(2, "0")}</b>, so it is wrong here too`,
    );
  return el("div", "wkf-r hot", bits.join(". "));
}

const invalid = (out: HTMLElement, s: string) => {
  const line = el("div", "result-line");
  line.append(el("span", "badge no", `"${esc(s.trim())}" is not a date`));
  line.append(el("span", "more", "needs YYYY-MM-DD, a real day, year 0001 to 9999"));
  out.append(line);
};

// What did THIS input exercise?
function noteFor(t: Ymd) {
  const { y, m, d } = t;
  const bits: string[] = [];
  if (y === 1 && m === 1 && d === 1)
    bits.push(
      "This date is the anchor, so the walk adds nothing (zero passes) and day 0 is a Monday. The formula still spends its five operations: the only input where walking is cheaper.",
    );
  if (m === 2 && d === 29)
    bits.push(
      `February 29 exists only because ${y} is a leap year, and the date validator needs the same <code class='inl'>isLeap</code> rule the weekday does.`,
    );
  if (y % 100 === 0)
    bits.push(
      isLeap(y)
        ? `${y} is divisible by 400, so the century rule is switched back off and it is a leap year.`
        : `${y} is divisible by 4 but not by 400, so it is <b>not</b> a leap year. Treating every 4th year as leap adds a phantom day and every date after February lands a weekday late.`,
    );
  if (bits.length === 0)
    bits.push(
      `Only the total modulo 7 matters. A common year is 365 = 52 weeks + 1 day, so each year just slides the weekday on by one (two after a leap year); everything else cancels.`,
    );
  return bits.join(" ");
}

// ── DEMO — walk every year ───────────────────────────────────────────────────
function mountWalk(host: HTMLElement) {
  controls(host, (s, out) => {
    const t = parseDate(s);
    if (!t) return invalid(out, s);
    const w = walk(t);
    const passes = w.yearPasses + w.monthPasses;
    const wrap = el("div", "wkf-wrap");
    wrap.append(resultLine(s, w.name));
    wrap.append(
      el("div", "wkf-bar", `<i style="width:${Math.max(0, (w.yearPasses / 9998) * 100)}%"></i>`),
      el(
        "div",
        "wkf-cap",
        `<b>${fmt(w.yearPasses)}</b> year passes (of at most 9,998) + <b>${w.monthPasses}</b> month pass${w.monthPasses === 1 ? "" : "es"}, each adding to <b>${fmt(w.days)}</b> days since 0001-01-01`,
      ),
      el(
        "div",
        "wkf-cap",
        `<span class="opcount hot"><span class="n">${fmt(passes)}</span> passes</span> · counting the leap days would do <b>${FORMULA_OPS}</b> operations for the same answer`,
      ),
      trapRow(t, s, w.name),
      el("div", "note", noteFor(t)),
    );
    out.append(wrap);
  });
}

// ── DEMO — count the leap days ───────────────────────────────────────────────
function mountCount(host: HTMLElement) {
  controls(host, (s, out) => {
    const t = parseDate(s);
    if (!t) return invalid(out, s);
    const c = count(t);
    const w = walk(t);
    const row = (k: string, v: string, hit = false) =>
      `<span class="k">${k}</span><span class="v${hit ? " hit" : ""}">${v}</span>`;
    const tab = el("div", "wkf-tab");
    tab.innerHTML = [
      row("whole years before this one, p = y − 1", fmt(c.p)),
      row(
        `leap days in them: ⌊${c.p}/4⌋ − ⌊${c.p}/100⌋ + ⌊${c.p}/400⌋`,
        `${fmt(c.q4)} − ${fmt(c.q100)} + ${fmt(c.q400)} = ${fmt(c.leaps)}`,
      ),
      row(`days to Jan 1: 365 × ${fmt(c.p)} + ${fmt(c.leaps)}`, fmt(c.toJan1)),
      row(
        `days to the 1st of month ${t.m}${c.bump ? " (+1, leap year past February)" : ""}`,
        String(c.monthOff),
      ),
      row(`day of the month, d − 1`, String(t.d - 1)),
      row(`total, n`, fmt(c.days)),
      row(`n mod 7 = ${c.days % 7} → ${c.name}`, c.name, true),
    ].join("");
    const wrap = el("div", "wkf-wrap");
    wrap.append(
      resultLine(s, c.name),
      tab,
      el(
        "div",
        "wkf-cap",
        `<span class="opcount cool"><span class="n">${FORMULA_OPS}</span> ops</span> · walking the calendar would do <b>${fmt(w.yearPasses + w.monthPasses)}</b> passes for the same answer`,
      ),
      trapRow(t, s, c.name),
      el("div", "note", noteFor(t)),
    );
    out.append(wrap);
  });
}

// ── STEP — shared plumbing ───────────────────────────────────────────────────
type Extra = {
  focus?: string;
  changed?: string[];
  eval?: { expr: string; val: boolean };
  done?: boolean;
};
const STEP_INPUT = {
  type: "text",
  label: "date =",
  value: must(CASES[4]),
  presets: CASES,
  hint: `YYYY-MM-DD; the first ${OFFICIAL} are official, ${CASES.length - OFFICIAL} are ours`,
};
const badStep = (s: string): DbgStep[] => [
  {
    line: 2,
    note: `<b>"${esc(s.trim())}"</b> is not a valid YYYY-MM-DD date (year 0001 to 9999, a day that exists in that month), so there is nothing to trace. Pick a chip.`,
    done: true,
    result: "invalid",
    frames: [{ title: `getWeekday("${esc(s.trim())}")`, vars: {}, changed: [], structs: [] }],
  },
];
const tok = (t: string, html: string) => `<span class="tok" data-t="${t}">${html}</span>`;

// ── STEP — walk every year ───────────────────────────────────────────────────
const SRC_WALK = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">getWeekday</span>(${tok("arg", "dateString")}) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> ${tok("parts", `[y, m, d] = dateString.<span class="fn">split</span>(<span class="st">"-"</span>).<span class="fn">map</span>(Number)`)};`,
  },
  {
    ln: 3,
    html: `  <span class="k">let</span> ${tok("init", "days = 0")};  <span class="cm">// since 0001-01-01, a Monday</span>`,
  },
  {
    ln: 4,
    html: `  <span class="k">for</span> (<span class="k">let</span> ${tok("ycond", "yr = 1; yr &lt; y")}; yr++) {`,
  },
  {
    ln: 5,
    html: `    ${tok("yadd", "days += <span class='fn'>isLeap</span>(yr) ? 366 : 365")};`,
  },
  { ln: 6, html: `  }` },
  {
    ln: 7,
    html: `  <span class="k">for</span> (<span class="k">let</span> ${tok("mcond", "mo = 1; mo &lt; m")}; mo++) {`,
  },
  {
    ln: 8,
    html: `    ${tok("madd", "days += <span class='fn'>daysIn</span>(mo, y)")};`,
  },
  { ln: 9, html: `  }` },
  { ln: 10, html: `  ${tok("dadd", "days += d - 1")};` },
  {
    ln: 11,
    html: `  <span class="k">return</span> ${tok("ret", "NAMES[days % 7]")};  <span class="cm">// Monday first</span>`,
  },
  { ln: 12, html: `}` },
];

// A long year loop would be thousands of identical steps. Show the first three passes and the last two, and
// replace the middle with ONE step that says how many passes it stands for and where `days` stands afterwards.
function traceWalk(input: string): DbgStep[] {
  const t = parseDate(input);
  if (!t) return badStep(input);
  const { y, m, d } = t;
  const steps: DbgStep[] = [];
  let days = 0;
  let yr = 1;
  let mo = 1;
  const S = (line: number, note: string, x: Extra = {}) => {
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = {};
    if (line >= 2) {
      vars["y"] = y;
      vars["m"] = m;
      vars["d"] = d;
    }
    if (line >= 3) vars["days"] = days;
    if (line === 4 || line === 5) vars["yr"] = yr;
    if (line === 7 || line === 8) vars["mo"] = mo;
    const name = must(NAMES[days % 7]);
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? name : undefined,
      frames: [
        {
          title: `getWeekday("${input.trim()}")`,
          vars,
          changed: x.changed ?? [],
          structs: [],
          ret: x.done ? { value: name } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `Find the weekday of <b>${input.trim()}</b> from the digits alone. No <code class='inl'>Date</code> object, so there is no time zone to leak in. The plan: count the days from a date whose weekday is known, then take that count modulo 7.`,
    { focus: "arg" },
  );
  S(
    2,
    `Split on "-" and convert: year <b>${y}</b>, month <b>${m}</b>, day <b>${d}</b>. They stay numbers so the loops below can compare them.`,
    { focus: "parts" },
  );
  S(
    3,
    `<code class='inl'>days</code> counts how far this date is from <b>0001-01-01</b>, the anchor. That day was a Monday in the proleptic Gregorian calendar (the Gregorian rules applied backwards, which is what the grader's 1111-11-11 assumes), so day 0 is Monday and the weekday is <code class='inl'>days % 7</code>.`,
    { focus: "init", changed: ["days"] },
  );

  // Year loop: yr = 1 .. y-1, each pass adds that year's length.
  const total = y - 1;
  const SHOW_HEAD = 3;
  const SHOW_TAIL = 2;
  const elide = total > SHOW_HEAD + SHOW_TAIL + 1;
  const pass = (n: number) => {
    yr = n;
    S(
      4,
      `Is <b>yr = ${yr}</b> still before <b>${y}</b>? Yes, so year ${yr} lies between the anchor and this date and its length must be added.`,
      { focus: "ycond", changed: ["yr"], eval: { expr: `${yr} < ${y}`, val: true } },
    );
    const len = isLeap(yr) ? 366 : 365;
    days += len;
    S(
      5,
      `${yr} ${isLeap(yr) ? `is a leap year (divisible by 4${yr % 100 === 0 ? " and by 400" : ""})` : yr % 100 === 0 ? "is a century not divisible by 400, so it is not a leap year" : "is not a leap year"}: add <b>${len}</b>. <code class='inl'>days</code> is now <b>${fmt(days)}</b>. One question asked, one addition made, for every single year.`,
      { focus: "yadd", changed: ["days"] },
    );
  };
  if (!elide) {
    for (let n = 1; n <= total; n++) pass(n);
  } else {
    for (let n = 1; n <= SHOW_HEAD; n++) pass(n);
    const from = SHOW_HEAD + 1;
    const to = total - SHOW_TAIL;
    let skipped = 0;
    for (let n = from; n <= to; n++) {
      days += isLeap(n) ? 366 : 365;
      skipped++;
    }
    yr = to;
    S(
      5,
      `Years <b>${from} to ${to}</b> run exactly the same two lines: <b>${fmt(skipped)}</b> more passes (omitted here so the trace stays readable), each asking <code class='inl'>isLeap</code> and adding 365 or 366. <code class='inl'>days</code> jumps to <b>${fmt(days)}</b>. This is the bill the leap-day count avoids.`,
      { focus: "yadd", changed: ["days", "yr"] },
    );
    for (let n = total - SHOW_TAIL + 1; n <= total; n++) pass(n);
  }
  yr = y;
  S(
    4,
    total === 0
      ? `<b>yr = 1</b> is not before <b>${y}</b>: this is year 1, the anchor year, so there are no earlier years to add. The loop body never runs.`
      : `<b>yr = ${yr}</b> is not before <b>${y}</b>, so the loop ends after <b>${fmt(total)}</b> passes. <code class='inl'>days</code> is the distance from the anchor to January 1 of ${y}.`,
    { focus: "ycond", changed: ["yr"], eval: { expr: `${yr} < ${y}`, val: false } },
  );

  // Month loop: mo = 1 .. m-1, each adds that month's length in year y.
  for (mo = 1; mo < m; mo++) {
    S(
      7,
      `Is <b>mo = ${mo}</b> before month <b>${m}</b>? Yes, so month ${mo} of ${y} is over by this date and its length counts.`,
      { focus: "mcond", changed: ["mo"], eval: { expr: `${mo} < ${m}`, val: true } },
    );
    const len = daysIn(mo, y);
    days += len;
    S(
      8,
      `Month ${mo} of ${y} has <b>${len}</b> days${mo === 2 ? (len === 29 ? ` (${y} is a leap year, so February has 29)` : ` (${y} is not a leap year, so February has 28)`) : ""}. <code class='inl'>days</code> is now <b>${fmt(days)}</b>.`,
      { focus: "madd", changed: ["days"] },
    );
  }
  S(
    7,
    m === 1
      ? `<b>mo = 1</b> is not before month <b>1</b>: this is January, so no whole months have passed.`
      : `<b>mo = ${mo}</b> is not before month <b>${m}</b>, so the loop ends after <b>${m - 1}</b> passes. <code class='inl'>days</code> is the distance from the anchor to the 1st of the month.`,
    { focus: "mcond", changed: ["mo"], eval: { expr: `${mo} < ${m}`, val: false } },
  );
  days += d - 1;
  S(
    10,
    `Add <b>d − 1 = ${d - 1}</b>, not d: the 1st of a month is zero days after the 1st, so the day of the month is an offset, one less than the number written. <code class='inl'>days</code> is <b>${fmt(days)}</b>.`,
    { focus: "dadd", changed: ["days"] },
  );
  const name = must(NAMES[days % 7]);
  const passes = y - 1 + (m - 1);
  S(
    11,
    `<b>${fmt(days)} mod 7 = ${days % 7}</b>, and index ${days % 7} of the Monday-first list is <b>${name}</b>. That took ${fmt(passes)} loop pass${passes === 1 ? "" : "es"}; the leap-day count does it in ${FORMULA_OPS} operations, whatever the year.`,
    { focus: "ret", done: true },
  );
  return steps;
}

// ── STEP — count the leap days ───────────────────────────────────────────────
const SRC_COUNT = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">getWeekday</span>(${tok("arg", "dateString")}) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> ${tok("parts", `[y, m, d] = dateString.<span class="fn">split</span>(<span class="st">"-"</span>).<span class="fn">map</span>(Number)`)};`,
  },
  {
    ln: 3,
    html: `  <span class="k">const</span> ${tok("p", "p = y - 1")};  <span class="cm">// whole years before this one</span>`,
  },
  {
    ln: 4,
    html: `  <span class="k">const</span> ${tok("leaps", "leaps = Math.<span class='fn'>floor</span>(p / 4) - Math.<span class='fn'>floor</span>(p / 100) + Math.<span class='fn'>floor</span>(p / 400)")};`,
  },
  { ln: 5, html: `  <span class="k">const</span> ${tok("jan1", "toJan1 = 365 * p + leaps")};` },
  {
    ln: 6,
    html: `  <span class="k">const</span> ${tok("month", "before = CUM[m - 1] + (m &gt; 2 &amp;&amp; <span class='fn'>isLeap</span>(y) ? 1 : 0)")};`,
  },
  { ln: 7, html: `  <span class="k">const</span> ${tok("total", "n = toJan1 + before + d - 1")};` },
  {
    ln: 8,
    html: `  <span class="k">return</span> ${tok("ret", "NAMES[n % 7]")};  <span class="cm">// Monday first</span>`,
  },
  { ln: 9, html: `}` },
];

function traceCount(input: string): DbgStep[] {
  const t = parseDate(input);
  if (!t) return badStep(input);
  const { y, m, d } = t;
  const c = count(t);
  const steps: DbgStep[] = [];
  let line = 1;
  const S = (ln: number, note: string, x: Extra = {}) => {
    line = ln;
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = {};
    if (line >= 2) {
      vars["y"] = y;
      vars["m"] = m;
      vars["d"] = d;
    }
    if (line >= 3) vars["p"] = c.p;
    if (line >= 4) vars["leaps"] = c.leaps;
    if (line >= 5) vars["toJan1"] = c.toJan1;
    if (line >= 6) vars["before"] = c.monthOff;
    if (line >= 7) vars["n"] = c.days;
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? c.name : undefined,
      frames: [
        {
          title: `getWeekday("${input.trim()}")`,
          vars,
          changed: x.changed ?? [],
          structs: [],
          ret: x.done ? { value: c.name } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `Find the weekday of <b>${input.trim()}</b> from the digits alone, so no time zone can leak in. Same plan as the walk (days since the Monday 0001-01-01, modulo 7), but the days are <b>computed</b>, not added up one year at a time.`,
    { focus: "arg" },
  );
  S(2, `Split on "-": year <b>${y}</b>, month <b>${m}</b>, day <b>${d}</b>.`, { focus: "parts" });
  S(
    3,
    `<b>p = ${c.p}</b> whole years sit between the anchor and January 1 of ${y}. This number replaces the entire year loop: it is used in arithmetic instead of as a loop bound.`,
    { focus: "p", changed: ["p"] },
  );
  S(
    4,
    `Every year has 365 days, plus one for each leap year among those ${fmt(c.p)}. Every 4th year is leap (<b>${fmt(c.q4)}</b>), minus the centuries (<b>${fmt(c.q100)}</b>, not leap), plus the centuries divisible by 400 (<b>${fmt(c.q400)}</b>, leap after all): <b>${fmt(c.q4)} − ${fmt(c.q100)} + ${fmt(c.q400)} = ${fmt(c.leaps)}</b>. Three divisions stand in for ${fmt(c.p)} calls to <code class='inl'>isLeap</code>.`,
    { focus: "leaps", changed: ["leaps"] },
  );
  S(
    5,
    `${fmt(c.p)} years × 365 days plus the ${fmt(c.leaps)} leap days is <b>${fmt(c.toJan1)}</b> days from the anchor to January 1 of ${y}, the same figure the year loop would have built up by additions.`,
    { focus: "jan1", changed: ["toJan1"] },
  );
  S(
    6,
    `<code class='inl'>CUM[${m - 1}]</code> is the number of days before month ${m} in a common year: <b>${CUM[m - 1]}</b>. ${
      c.bump
        ? `${y} is a leap year and the date is past February, so February's extra day is already behind us: <b>+1</b>.`
        : m <= 2
          ? `A January or February date never gets the leap correction, even in a leap year: February 29 has not happened yet (or is today).`
          : `${y} is not a leap year, so no correction.`
    } <code class='inl'>before</code> is <b>${c.monthOff}</b>. A table lookup replaces the month loop.`,
    { focus: "month", changed: ["before"] },
  );
  S(
    7,
    `Add the days into the month, <b>d − 1 = ${d - 1}</b> (the 1st is offset zero): <b>${fmt(c.toJan1)} + ${c.monthOff} + ${d - 1} = ${fmt(c.days)}</b> days since 0001-01-01.`,
    { focus: "total", changed: ["n"] },
  );
  S(
    8,
    `<b>${fmt(c.days)} mod 7 = ${c.days % 7}</b>, and index ${c.days % 7} of the Monday-first list is <b>${c.name}</b>. ${FORMULA_OPS} operations, the same for 0001 and for 9999; the walk needed ${fmt(y - 1 + m - 1)} passes for this date.`,
    { focus: "ret", done: true },
  );
  return steps;
}

export default {
  n: 88,
  id: "weekday-finder",
  title: "Weekday Finder",
  dates: ["2025-11-06"],
  statement: `Given a string date in the format <code class="inl">YYYY-MM-DD</code>, return the day of the week: <code class="inl">"Sunday"</code>, <code class="inl">"Monday"</code>, <code class="inl">"Tuesday"</code>, <code class="inl">"Wednesday"</code>, <code class="inl">"Thursday"</code>, <code class="inl">"Friday"</code> or <code class="inl">"Saturday"</code>. <span class="rule">Be sure to ignore time zones. Example: <code class="inl">getWeekday("2025-11-06")</code> → <code class="inl">"Thursday"</code>.</span>`,
  variants: [
    {
      name: "Walk every year",
      tone: "brute",
      cost: "O(year) — one pass per year",
      approach: `Count the days from <code class='inl'>0001-01-01</code> (a Monday) by walking the calendar: add 365 or 366 for every year before this one, then the length of every month before this one, then the day. Take the total mod 7. It never touches a <code class='inl'>Date</code>, so there is no time zone to get wrong; the red line shows what the one-liner <code class='inl'>new Date(s).getDay()</code> answers west of Greenwich. The waste is asking <code class='inl'>isLeap</code> once per year to learn what a count gives in one go: 2,344 questions for 2345. It passes all five official cases (the grader never times it), so the cost gap is ours to show: try <b>2345-10-01</b>, then <b>0001-01-01</b>, where the walk does nothing. Dates 2024-02-29, 2100-03-01 and 0001-01-01 are ours. Type any date from 0001-01-01 to 9999-12-31.`,
      code: `// Walk the calendar from 0001-01-01 (a Monday), adding every year and month passed.
function getWeekday(dateString: string): string {
  const NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const isLeap = (y: number) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const [y, m, d] = dateString.split("-").map(Number);
  let days = 0;                                              // days since 0001-01-01
  for (let yr = 1; yr < y; yr++) days += isLeap(yr) ? 366 : 365;   // one pass per year
  for (let mo = 1; mo < m; mo++) days += mo === 2 && isLeap(y) ? 29 : MONTH[mo - 1];
  days += d - 1;                                             // the 1st is offset zero
  return NAMES[days % 7];
}`,
      mount: mountWalk,
    },
    {
      name: "Step: walk every year",
      tone: "brute",
      cost: "line-by-line",
      approach: `A debugger for the walk. Watch <code class='inl'>days</code> climb by 365 or 366 per year, then by a month length per month. On a long year loop the trace shows the first three passes and the last two, and one step stands in for all the passes between (its note says how many, and where <code class='inl'>days</code> stands after them). The default is <b>2345-10-01</b>, the official case that makes the walk grind. <b>2100-03-01</b> is the century that is not a leap year, and <b>0001-01-01</b> skips both loops. The first five are official, the last three are ours. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, { source: SRC_WALK, trace: traceWalk, input: STEP_INPUT }),
    },
    {
      name: "Count leap days",
      tone: "opt",
      cost: "O(1) — 5 operations",
      approach: `The same total, computed. A year before this one is 365 days plus one if it was leap, so <code class='inl'>p</code> whole years hold <code class='inl'>365 p + ⌊p/4⌋ − ⌊p/100⌋ + ⌊p/400⌋</code> days: every 4th year, minus the centuries, plus the centuries divisible by 400. A twelve-entry table gives the days before the month (plus one past February in a leap year), the day finishes it, and the weekday is the total mod 7. Three divisions replace the year loop and a lookup replaces the month loop. Same answers, same five official cases: the blue counter against the red one on <b>2345-10-01</b> and <b>1111-11-11</b>. The tab lays out each term of the sum for the date you pick. (Sakamoto's well-known one-liner is this same count folded into a table of month offsets.)`,
      code: `// Count the days to the date instead of walking to it; the weekday is that count mod 7.
function getWeekday(dateString: string): string {
  const NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const CUM = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334]; // days before each month
  const isLeap = (y: number) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const [y, m, d] = dateString.split("-").map(Number);
  const p = y - 1;                                                      // whole years before this one
  const leaps = Math.floor(p / 4) - Math.floor(p / 100) + Math.floor(p / 400);
  const before = CUM[m - 1] + (m > 2 && isLeap(y) ? 1 : 0);             // this year's leap day, if passed
  const n = 365 * p + leaps + before + d - 1;                           // days since 0001-01-01, a Monday
  return NAMES[n % 7];
}`,
      mount: mountCount,
    },
    {
      name: "Step: count leap days",
      tone: "opt",
      cost: "line-by-line",
      approach: `The same input as the walk trace, run as a count. Seven statements, no loops: <code class='inl'>p</code>, the leap-day count, the days to January 1, the month offset, then the total and its remainder. Compare the step count with the walk's on <b>2345-10-01</b> (and note the walk's middle is elided; its note gives the real pass count). On <b>2100-03-01</b> watch <code class='inl'>isLeap(2100)</code> refuse the +1 that 2024-style years get, because 2100 is a century not divisible by 400. On <b>0001-01-01</b> every term is zero and day 0 is Monday. The first five cases are official, the last three are ours. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, { source: SRC_COUNT, trace: traceCount, input: STEP_INPUT }),
    },
  ],
} satisfies Challenge;
