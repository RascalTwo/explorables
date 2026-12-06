// #109 · What's My Age Again? — subtract the years, minus one if the birthday is still ahead.
// The year difference alone is the age only on or after the birthday. Before it, the person is a year younger, and "before"
// is a comparison of (month, day) pairs: an earlier month, or the same month and an earlier day. A birthday ON today
// counts as reached (you turn the new age that day), so the day comparison is a strict "today's day < birthday's day".
// Read the dates as digits, not as Date objects: split "YYYY-MM-DD" and compare numbers. There is no time zone to get
// wrong, no 0-based month (getMonth() is 0 for January), and no clock to read.
// The statement pins the day: "as of November 27th, 2025". So the reference date is a PARAMETER whose default is
// "2025-11-27", and the official answers are only right for that day (calculateAge("2000-11-20") is 25 then, 26 a year
// later). A solution that calls new Date() passes only on the challenge's own day and fails from the next day on; the demo's "today" box is that
// parameter, defaulting to the challenge's own day.
// The two tempting shortcuts, scored on every input in the demo (red when they differ):
//   • year difference only        - 2000-12-01 on 2025-11-27 gives 25 where the answer is 24: it never asks about the birthday.
//   • floor(days / 365.25)         - passes all 5 official cases, but a birthday ON today gives 24, not 25 (6 leap days
//                                    make 9131 days, and 9131 / 365.25 = 24.9993). Our "same day" case is the one that shows it.
// ONE approach, deliberately. Counting years forward from the birth date until the next one passes today, or building a
// Date for this year's birthday and comparing, are the same (month, day) comparison spelled differently and no cheaper
// (CONTRIBUTING Tier 3 §1 and §2).
import { must } from "@viz/kit";
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

const AS_OF = "2025-11-27"; // the challenge's own day: every official answer assumes it

interface Case {
  b: string; // birthday
  t: string; // "today"
  want?: number; // freeCodeCamp's expected answer (official cases only)
}
// The 5 official freeCodeCamp cases in the grader's order (today = 2025-11-27), then four of ours.
//   2000-11-20  25  same month, earlier day: birthday passed
//   2000-12-01  24  later month: not yet
//   2014-10-25  11  earlier month: passed
//   1994-01-06  31  earlier month (January): passed
//   1994-12-14  30  later month: not yet
//   2000-11-27  25  ours: the birthday IS today. Counts as reached; floor(days / 365.25) says 24
//   2000-11-28  24  ours: the birthday is tomorrow, one day short. The same month as today, so only the day tells
//   2000-02-29  24  ours: a leap-day birthday, asked on 2025-02-28. 2025 has no Feb 29; the (month, day) compare
//                   says "not yet" on Feb 28 and "reached" from Mar 1
//   2000-11-20  26  ours: the official first case with today = 2026-11-27 (the answer moves with the date you give it)
const CASES: Case[] = [
  { b: "2000-11-20", t: AS_OF, want: 25 },
  { b: "2000-12-01", t: AS_OF, want: 24 },
  { b: "2014-10-25", t: AS_OF, want: 11 },
  { b: "1994-01-06", t: AS_OF, want: 31 },
  { b: "1994-12-14", t: AS_OF, want: 30 },
  { b: "2000-11-27", t: AS_OF },
  { b: "2000-11-28", t: AS_OF },
  { b: "2000-02-29", t: "2025-02-28" },
  { b: "2000-11-20", t: "2026-11-27" },
];
const OFFICIAL = 5; // CASES[0..4] are freeCodeCamp's; the rest are ours.
// A case as the one-line text the step-through takes: just the birthday when today is the default.
const text = (c: Case) => (c.t === AS_OF ? c.b : `${c.b} ${c.t}`);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

interface D {
  y: number;
  m: number;
  d: number;
  ms: number; // midnight UTC, for the day-count shortcut only
}
// Strict YYYY-MM-DD naming a real day.
function parseDate(s: string): D | null {
  const g = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(s.trim());
  if (!g) return null;
  const y = Number(g[1]);
  const m = Number(g[2]);
  const d = Number(g[3]);
  const t = new Date(Date.UTC(2000, 0, 1));
  t.setUTCFullYear(y, m - 1, d);
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d
    ? { y, m, d, ms: t.getTime() }
    : null;
}
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (x: D) => `${String(x.y).padStart(4, "0")}-${pad(x.m)}-${pad(x.d)}`;
const myClock = () => {
  const n = new Date();
  return `${String(n.getFullYear()).padStart(4, "0")}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
};

// How this birthday sits against today, in (month, day) terms: the whole of the decision.
type Kind = "earlier-month" | "later-month" | "earlier-day" | "later-day" | "same-day";
function kindOf(b: D, t: D): Kind {
  if (t.m !== b.m) return t.m > b.m ? "earlier-month" : "later-month";
  return t.d === b.d ? "same-day" : t.d > b.d ? "earlier-day" : "later-day";
}
// "earlier-month" reads from the birthday's side: the birthday's month is earlier than today's, so it has passed.
const reachedKinds = new Set<Kind>(["earlier-month", "earlier-day", "same-day"]);
const ageOn = (b: D, t: D) => t.y - b.y - (reachedKinds.has(kindOf(b, t)) ? 0 : 1);

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .mya-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .mya-year { position:relative; margin:30px 8px 50px; }
    .mya-track { position:relative; height:14px; border-radius:7px; background:var(--panel-2); border:1px solid var(--border); overflow:hidden; display:flex; }
    .mya-track i { flex:1; border-right:1px solid var(--border); }
    .mya-track i:last-child { border-right:none; }
    .mya-fill { position:absolute; left:0; top:0; bottom:0; background:var(--accent); opacity:.28; }
    .mya-mon { display:flex; font:10px var(--mono); color:var(--muted); margin-top:3px; }
    .mya-mon span { flex:1; text-align:center; }
    .mya-mk { position:absolute; top:-2px; width:3px; height:18px; border-radius:2px; transform:translateX(-1px); }
    .mya-mk span { position:absolute; font:700 11px var(--mono); white-space:nowrap; }
    .mya-mk.t { background:var(--accent); } .mya-mk.t span { bottom:22px; color:var(--accent); }
    .mya-mk.b.ok { background:var(--good); } .mya-mk.b.ok span { top:36px; color:var(--good); }
    .mya-mk.b.no { background:var(--warn); } .mya-mk.b.no span { top:36px; color:var(--warn); }
    .mya-eq { display:flex; flex-wrap:wrap; gap:8px; align-items:stretch; }
    .mya-box { flex:1 1 170px; border:1px solid var(--border); background:var(--panel-2); border-radius:8px; padding:7px 10px; font:12px var(--mono); color:var(--muted); }
    .mya-box b { display:block; font:700 15px var(--mono); color:var(--text); margin-top:3px; }
    .mya-box.ok { border-color:var(--good); } .mya-box.no { border-color:var(--warn); }
    .mya-box.fin { border-color:var(--accent); } .mya-box.fin b { color:var(--accent); }
    .mya-r { font:12px var(--mono); padding:5px 10px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); align-self:flex-start; }
    .mya-r.hot { border-color:var(--danger); color:var(--danger); }
    .mya-r b { color:var(--text); }
    .mya-r.hot b { color:var(--danger); }
  `,
    ),
  );
}

const invalid = (out: HTMLElement, s: string) => {
  const line = el("div", "result-line");
  line.append(el("span", "badge no", `"${esc(s.trim())}" is not a date`));
  line.append(el("span", "more", "needs YYYY-MM-DD and a day that exists in that month"));
  out.append(line);
};

// What did THIS input exercise?
function noteFor(b: D, t: D, kind: Kind) {
  const md = `${pad(b.m)}-${pad(b.d)}`;
  const tmd = `${pad(t.m)}-${pad(t.d)}`;
  const byKind: Record<Kind, string> = {
    "earlier-month": `The birthday's month (<b>${MONTHS[b.m - 1]}</b>) is before today's (${MONTHS[t.m - 1]}), so it has passed this year and the days do not matter: the age is the year difference.`,
    "later-month": `The birthday's month (<b>${MONTHS[b.m - 1]}</b>) comes after today's (${MONTHS[t.m - 1]}), so this year's birthday is still ahead: one year less than the year difference.`,
    "earlier-day": `Same month, so the day decides: <b>${md}</b> is before ${tmd}, the birthday was ${t.d - b.d} day${t.d - b.d === 1 ? "" : "s"} ago. Reached, so no subtraction. The month test alone could not settle this.`,
    "later-day": `Same month, so the day decides: <b>${md}</b> is ${b.d - t.d} day${b.d - t.d === 1 ? "" : "s"} after ${tmd}. Not yet, so subtract one. The month test alone could not settle this.`,
    "same-day": `Today <b>is</b> the birthday (${md}). The strict <code class='inl'>td &lt; bd</code> is false, so it counts as reached and the person turns ${t.y - b.y} today. A <code class='inl'>&lt;=</code> here would take a year off on the one day it is celebrated.`,
  };
  const bits: string[] = [byKind[kind]];
  if (b.m === 2 && b.d === 29 && !isLeap(t.y))
    bits.push(
      `${t.y} has no Feb 29. Comparing (month, day) pairs needs no special case: it is "not yet" through Feb 28 and "reached" from Mar 1.`,
    );
  if (iso(t) !== AS_OF)
    bits.push(
      `This is <b>not</b> the challenge's day: the official answers assume today is ${AS_OF}.`,
    );
  return bits.join(" ");
}

// ── DEMO — the year, the birthday and today ──────────────────────────────────
function mount(host: HTMLElement) {
  ensureStyle();
  const first = must(CASES[0]);
  const ctl = el("div", "controls");
  const bIn = el("input");
  bIn.type = "text";
  bIn.value = first.b;
  bIn.style.width = "120px";
  bIn.maxLength = 10;
  const tIn = el("input");
  tIn.type = "text";
  tIn.value = first.t;
  tIn.style.width = "120px";
  tIn.maxLength = 10;
  ctl.append(
    el("span", "ctl-label", "birthday ="),
    bIn,
    el("span", "ctl-label", "today ="),
    tIn,
    el("span", "muted", "YYYY-MM-DD"),
  );

  const pre = el("div", "controls");
  CASES.forEach((c, i) => {
    const b = el("button", "chip", esc(c.t === AS_OF ? c.b : `${c.b} @ ${c.t}`));
    b.title =
      i < OFFICIAL ? `official freeCodeCamp case (answer ${c.want}, as of ${AS_OF})` : "ours";
    b.addEventListener("click", () => {
      bIn.value = c.b;
      tIn.value = c.t;
      render();
    });
    pre.append(b);
  });
  const clock = el("div", "controls");
  const reset = el("button", "chip", `today = ${AS_OF}`);
  reset.title = "the challenge's own day: the official answers assume it";
  reset.addEventListener("click", () => {
    tIn.value = AS_OF;
    render();
  });
  const mine = el("button", "chip", "today = my clock");
  mine.title = "read this machine's date: the official answers stop matching";
  mine.addEventListener("click", () => {
    tIn.value = myClock();
    render();
  });
  clock.append(
    reset,
    mine,
    el(
      "span",
      "muted",
      `"today" defaults to ${AS_OF}, the day the challenge ran: the five official answers are only right for it`,
    ),
  );

  const out = el("div");
  host.append(ctl, pre, clock, out);
  bIn.addEventListener("input", render);
  tIn.addEventListener("input", render);
  render();

  function render() {
    out.innerHTML = "";
    const b = parseDate(bIn.value);
    if (!b) return invalid(out, bIn.value);
    const t = parseDate(tIn.value);
    if (!t) return invalid(out, tIn.value);
    const kind = kindOf(b, t);
    const reached = reachedKinds.has(kind);
    const age = ageOn(b, t);
    const official = CASES.slice(0, OFFICIAL).find((c) => c.b === iso(b));
    const wrap = el("div", "mya-wrap");

    const line = el("div", "result-line");
    const dflt = iso(t) === AS_OF;
    line.append(
      el(
        "span",
        `badge ${official && dflt && official.want !== age ? "no" : "ok"}`,
        `calculateAge("${esc(iso(b))}"${dflt ? "" : `, "${esc(iso(t))}"`}) → ${age}`,
      ),
    );
    if (official && dflt) line.append(el("span", "more", "matches freeCodeCamp's expected output"));
    else if (official)
      line.append(
        el("span", "more", `official answer is ${official.want} as of ${AS_OF}; today moved it`),
      );
    wrap.append(line);

    if (b.ms >= t.ms)
      wrap.append(
        el(
          "div",
          "mya-r hot",
          `outside the statement: it promises a birthday <b>before</b> today. ${b.ms === t.ms ? "Born today is age 0, and the formula says so." : "A future birthday gives a negative age."}`,
        ),
      );

    // The year, Jan 1 to Dec 31, with today and this year's birthday on it.
    const pos = (m: number, d: number) =>
      ((Date.UTC(2000, m - 1, d) - Date.UTC(2000, 0, 1)) / (366 * 864e5)) * 100;
    const place = (p: number) => `left:${p}%;`;
    const lab = (p: number) =>
      p > 80 ? "right:0;" : p < 14 ? "left:0;" : "left:50%;transform:translateX(-50%);";
    const tp = pos(t.m, t.d);
    const bp = pos(b.m, b.d);
    const year = el("div", "mya-year");
    const track = el("div", "mya-track", MONTHS.map(() => "<i></i>").join(""));
    const fill = el("div", "mya-fill");
    fill.style.width = `${tp}%`;
    track.append(fill);
    year.append(track);
    const mon = el("div", "mya-mon", MONTHS.map((m) => `<span>${m}</span>`).join(""));
    year.append(mon);
    const tm = el(
      "div",
      "mya-mk t",
      `<span style="${lab(tp)}">today ${pad(t.m)}-${pad(t.d)}</span>`,
    );
    tm.setAttribute("style", place(tp));
    const bm = el(
      "div",
      `mya-mk b ${reached ? "ok" : "no"}`,
      `<span style="${lab(bp)}">birthday ${pad(b.m)}-${pad(b.d)} ${reached ? "passed" : "not yet"}</span>`,
    );
    bm.setAttribute("style", place(bp));
    year.append(tm, bm);
    wrap.append(year);

    const eq = el("div", "mya-eq");
    eq.append(el("div", "mya-box", `year difference<b>${t.y} − ${b.y} = ${t.y - b.y}</b>`));
    eq.append(
      el(
        "div",
        `mya-box ${reached ? "ok" : "no"}`,
        `this year's birthday ${pad(b.m)}-${pad(b.d)} vs today ${pad(t.m)}-${pad(t.d)}<b>${reached ? "reached: take off 0" : "not yet: take off 1"}</b>`,
      ),
    );
    eq.append(el("div", "mya-box fin", `age<b>${age}</b>`));
    wrap.append(eq);

    // The two shortcuts, scored on this very input.
    const yearOnly = t.y - b.y;
    const byDays = Math.floor((t.ms - b.ms) / 864e5 / 365.25);
    const short = (what: string, v: number) =>
      el(
        "div",
        `mya-r${v !== age ? " hot" : ""}`,
        `${what} → <b>${v}</b>${v !== age ? " ✗" : " (the same here, by luck)"}`,
      );
    wrap.append(short("<code class='inl'>year difference only</code>", yearOnly));
    wrap.append(short("<code class='inl'>Math.floor(days / 365.25)</code>", byDays));
    wrap.append(el("div", "note", noteFor(b, t, kind)));
    out.append(wrap);
  }
}

// ── STEP — split both dates, subtract the years, compare (month, day) ────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">calculateAge</span>(<span class="tok" data-t="arg">birthday, asOf = <span class="st">"${AS_OF}"</span></span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> <span class="tok" data-t="b">[by, bm, bd] = birthday.<span class="fn">split</span>(<span class="st">"-"</span>).<span class="fn">map</span>(Number)</span>;`,
  },
  {
    ln: 3,
    html: `  <span class="k">const</span> <span class="tok" data-t="t">[ty, tm, td] = asOf.<span class="fn">split</span>(<span class="st">"-"</span>).<span class="fn">map</span>(Number)</span>;`,
  },
  {
    ln: 4,
    html: `  <span class="k">let</span> <span class="tok" data-t="age">age = ty - by</span>;`,
  },
  {
    ln: 5,
    html: `  <span class="k">if</span> (<span class="tok" data-t="test">tm &lt; bm || (tm === bm &amp;&amp; td &lt; bd)</span>) {`,
  },
  {
    ln: 6,
    html: `    <span class="tok" data-t="dec">age--</span>;  <span class="cm">// this year's birthday is still ahead</span>`,
  },
  { ln: 7, html: `  }` },
  {
    ln: 8,
    html: `  <span class="k">return</span> <span class="tok" data-t="ret">age</span>;`,
  },
  { ln: 9, html: `}` },
];

const badStep = (s: string): DbgStep[] => [
  {
    line: 2,
    note: `<b>"${esc(s.trim())}"</b> is not "birthday" or "birthday today", each a real YYYY-MM-DD date, so there is nothing to trace. Pick a chip.`,
    done: true,
    result: "invalid",
    frames: [{ title: `calculateAge("${esc(s.trim())}")`, vars: {}, changed: [], structs: [] }],
  },
];

function trace(input: string): DbgStep[] {
  const parts = input.trim().split(/\s+/u);
  if (parts.length === 0 || parts.length > 2) return badStep(input);
  const b = parseDate(parts[0] ?? "");
  const t = parseDate(parts[1] ?? AS_OF);
  if (!b || !t) return badStep(input);
  const age0 = t.y - b.y;
  const monthLater = t.m < b.m; // this year's birthday month has not come
  const sameMonth = t.m === b.m;
  const dayEarlier = t.d < b.d;
  const test = monthLater || (sameMonth && dayEarlier);
  const age = test ? age0 - 1 : age0;
  const dflt = iso(t) === AS_OF;
  const title = `calculateAge("${iso(b)}"${dflt ? "" : `, "${iso(t)}"`})`;
  const steps: DbgStep[] = [];

  const S = (
    line: number,
    note: string,
    x: {
      focus?: string;
      changed?: string[];
      eval?: { expr: string; val: boolean };
      done?: boolean;
      age?: number;
    } = {},
  ) => {
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = { birthday: `"${iso(b)}"`, asOf: `"${iso(t)}"` };
    if (line >= 2) Object.assign(vars, { by: b.y, bm: b.m, bd: b.d });
    if (line >= 3) Object.assign(vars, { ty: t.y, tm: t.m, td: t.d });
    if (line >= 4) vars["age"] = x.age ?? age0;
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? age : undefined,
      frames: [
        {
          title,
          vars,
          changed: x.changed ?? [],
          structs: [],
          ret: x.done ? { value: age } : undefined,
        },
      ],
    });
  };

  S(
    1,
    dflt
      ? `Age of someone born <b>${iso(b)}</b>, as of <b>${AS_OF}</b>: the second parameter defaults to the challenge's own day, so the official answers hold. No <code class='inl'>new Date()</code>: reading the clock would change the answer every year.`
      : `Age of someone born <b>${iso(b)}</b>, as of <b>${iso(t)}</b>: this case passes a second date, so the default ${AS_OF} is overridden and the official answers do not apply.`,
    { focus: "arg" },
  );
  S(
    2,
    `Split the birthday on <code class='inl'>"-"</code> and read each piece as a number: year <b>${b.y}</b>, month <b>${b.m}</b>, day <b>${b.d}</b>. Plain digits, so no time zone and no 0-based month.`,
    { focus: "b" },
  );
  S(
    3,
    `The same split for the reference day: year <b>${t.y}</b>, month <b>${t.m}</b>, day <b>${t.d}</b>.`,
    { focus: "t" },
  );
  S(
    4,
    `Start from the year difference: <b>${t.y} - ${b.y} = ${age0}</b>. That is the age on or after this year's birthday, and one too many before it.`,
    { focus: "age", changed: ["age"] },
  );
  S(
    5,
    monthLater
      ? `<b>${t.m} &lt; ${b.m}</b>: today's month is before the birthday's, so the first clause alone decides it. The birthday has not come yet this year.`
      : sameMonth
        ? dayEarlier
          ? `Months are equal (<b>${t.m}</b>), so the day decides: <b>${t.d} &lt; ${b.d}</b> is true. The birthday is ${b.d - t.d} day${b.d - t.d === 1 ? "" : "s"} away: not yet.`
          : t.d === b.d
            ? `Months are equal and so are the days: <b>${t.d} &lt; ${b.d}</b> is false. Today is the birthday and it counts as reached, so nothing is taken off.`
            : `Months are equal, so the day decides: <b>${t.d} &lt; ${b.d}</b> is false. The birthday was ${t.d - b.d} day${t.d - b.d === 1 ? "" : "s"} ago: already reached.`
        : `<b>${t.m} &lt; ${b.m}</b> is false and the months differ (${t.m} &gt; ${b.m}), so the second clause cannot hold either: the birthday's month is already behind us.`,
    {
      focus: "test",
      eval: { expr: `${t.m} < ${b.m} || (${t.m} === ${b.m} && ${t.d} < ${b.d})`, val: test },
    },
  );
  if (test)
    S(
      6,
      `This year's birthday is still ahead, so the year difference overcounts by one: <b>${age0} - 1 = ${age}</b>.`,
      { focus: "dec", changed: ["age"], age },
    );
  S(8, `Return <b>${age}</b>.`, { focus: "ret", done: true, age });
  return steps;
}

export default {
  n: 109,
  id: "whats-my-age-again",
  title: "What's My Age Again?",
  dates: ["2025-11-27"],
  statement: `Given the date of someone's birthday in the format <code class="inl">YYYY-MM-DD</code>, return the person's age as of November 27th, 2025. Assume all birthdays are valid dates before November 27th, 2025. Return the age as an integer. Be sure to account for whether the person has already had their birthday in 2025. <span class="rule">Example: <code class="inl">calculateAge("2000-11-20")</code> → <code class="inl">25</code>; <code class="inl">calculateAge("2000-12-01")</code> → <code class="inl">24</code>.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(1)",
      approach: `Subtract the years, then take one off if this year's birthday is still ahead: the birthday's month is later than today's, or the months match and the birthday's day is later. A birthday <b>on</b> today counts as reached. Read both dates as digits (<code class='inl'>split("-").map(Number)</code>), not as <code class='inl'>Date</code> objects: no time zone, no 0-based month. The statement says "as of November 27th, 2025", so the reference day is a parameter defaulting to <b>${AS_OF}</b>; the <b>today</b> box is that parameter, and the five official answers are right only while it reads ${AS_OF} (<b>today = my clock</b> shows them go stale). The two red lines score the shortcuts: <b>year difference only</b> is wrong whenever the birthday is ahead, and <b>floor(days / 365.25)</b> passes all five official cases but gives 24 for a birthday on today (the <b>2000-11-27</b> chip). The first five chips are official; the other four are ours: the birthday today, tomorrow, a leap day, and the same birthday on another year's today.`,
      code: `// Subtract the years, then take one back if this year's birthday hasn't come yet.
// The statement pins the day ("as of November 27th, 2025"), so the reference day is a parameter, not new Date().
function calculateAge(birthday: string, asOf: string = "${AS_OF}"): number {
  const [by, bm, bd] = birthday.split("-").map(Number);
  const [ty, tm, td] = asOf.split("-").map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age--; // birthday still ahead; td === bd counts as reached
  return age;
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `Split both dates, take the year difference, then ask whether this year's birthday has come. The default is <b>2000-12-01</b>: a later month, so one comes off (24). <b>2000-11-20</b> is the same month and an earlier day, <b>2014-10-25</b> and <b>1994-01-06</b> an earlier month, <b>1994-12-14</b> a later one, and those five are official. Ours: <b>2000-11-27</b> (the birthday is today, reached), <b>2000-11-28</b> (one day short: same month, the day decides), the leap-day birthday asked on <b>2025-02-28</b>, and <b>2000-11-20 2026-11-27</b> (a second date moves today and the answer with it). Type a birthday, or a birthday then a today, separated by a space. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            type: "text",
            label: "birthday [today] =",
            value: CASES[1] ? text(CASES[1]) : "",
            presets: CASES.map(text),
            hint: `YYYY-MM-DD, then optionally a second date for today (default ${AS_OF}); the first ${OFFICIAL} presets are official`,
          },
        }),
    },
  ],
} satisfies Challenge;
