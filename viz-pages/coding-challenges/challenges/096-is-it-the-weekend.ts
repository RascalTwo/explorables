// #96 · Is It the Weekend? — read the weekday in the zone you parsed it in: getUTCDay.
// The prompt ends with "ignore your local timezone", and the tempting one-liner is exactly where the zone sneaks in:
//   new Date("2025-11-14") parses a date-only string as midnight UTC, but .getDay() reads that instant in LOCAL time.
//   West of Greenwich it is still the evening before, so the weekday comes out one early. In New York every answer
//   but Sunday's is wrong, and a Saturday reads as Friday ("1 day until the weekend." for a day that is the weekend).
// The fix is one word: .getUTCDay() reads the instant in the zone it was parsed in. Then it is arithmetic on 0..6
// (Sunday is 0, Saturday is 6): 0 and 6 are the weekend, any other day d is 6 - d days from Saturday, and the
// singular "day" is the only plural to special-case (Friday is the one day with exactly 1 to go).
// ONE approach, deliberately. Counting forward one day at a time until a Saturday turns up is the same 6 - d taken
// in at most 5 steps: same answer, nothing on screen to watch differ (CONTRIBUTING Tier 3 §1 and §3).
// The timezone trap hides in the grader too: it runs in your zone, so a local-time version can pass or fail depending
// on where the test machine is. The red line under the strip scores that shortcut as if the clock were in New York.
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

// The 6 official freeCodeCamp cases in the grader's order. No invented presets: they already land on every branch.
//   2025-11-14  Friday     1 day: the one singular
//   2025-01-01  Wednesday  3 days
//   2025-12-06  Saturday   the weekend, first half
//   2026-01-27  Tuesday    4 days
//   2026-09-07  Monday     5 days: the longest wait, and the one where the local-time shortcut says "weekend"
//   2026-11-29  Sunday     the weekend, other end; day 0, the only weekend day the shortcut gets right by luck
const CASES = ["2025-11-14", "2025-01-01", "2025-12-06", "2026-01-27", "2026-09-07", "2026-11-29"];
const OFFICIAL = CASES.length;
const WANT: Record<string, string> = {
  "2025-11-14": "1 day until the weekend.",
  "2025-01-01": "3 days until the weekend.",
  "2025-12-06": "It's the weekend!",
  "2026-01-27": "4 days until the weekend.",
  "2026-09-07": "5 days until the weekend.",
  "2026-11-29": "It's the weekend!",
};

const NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const answerFor = (day: number) => {
  if (day === 0 || day === 6) return "It's the weekend!";
  const days = 6 - day;
  return `${days} ${days === 1 ? "day" : "days"} until the weekend.`;
};

// Strict YYYY-MM-DD naming a real day; returns the weekday 0 (Sunday) to 6 (Saturday), read in UTC.
function parseDay(s: string): number | null {
  const t = s.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(t)) return null;
  const d = new Date(t);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== t) return null;
  return d.getUTCDay();
}
// The weekday a New York clock would read for the same instant: midnight UTC is 7 pm the evening before.
const nyDay = (day: number) => (day + 6) % 7;

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .iw-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .iw-week { display:grid; grid-template-columns:repeat(7, minmax(0, 1fr)); gap:6px; }
    .iw-d { border:1px solid var(--border); background:var(--panel-2); border-radius:8px; padding:8px 4px; text-align:center; font:700 12px var(--mono); color:var(--muted); position:relative; }
    .iw-d.wk { border-style:dashed; }
    .iw-d.cur { border-color:var(--accent); color:var(--accent); }
    .iw-d.go { color:var(--text); }
    .iw-d.sat { border-color:var(--good); color:var(--good); }
    .iw-d i { display:block; font:700 15px var(--mono); font-style:normal; margin-top:3px; min-height:18px; }
    .iw-r { font:12px var(--mono); padding:5px 10px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); align-self:flex-start; }
    .iw-r.hot { border-color:var(--danger); color:var(--danger); }
    .iw-r b { color:var(--text); }
    .iw-r.hot b { color:var(--danger); }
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
function noteFor(day: number) {
  if (day === 0)
    return `Sunday is day <b>0</b>: the weekend is <b>0 or 6</b>, so one test covers both ends. Subtracting would give 6 here (6 - 0), which is why the weekend check has to come first.`;
  if (day === 6)
    return `Saturday is day <b>6</b>, the start of the weekend, so the answer is the weekend message and not "0 days". Read in New York time this same instant is still Friday evening.`;
  if (day === 5)
    return `Friday is the only day with exactly <b>1</b> day to go, so it is the only one that needs the singular "day". Every other weekday is plural.`;
  return `A weekday d is <b>6 - d</b> days from Saturday (day 6): ${NAMES[day]} is day ${day}, so ${6 - day} days. Only Friday is singular.`;
}

// ── DEMO — the week, and the shortcut ────────────────────────────────────────
function mount(host: HTMLElement) {
  ensureStyle();
  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "text";
  inp.value = CASES[4] ?? "";
  inp.style.width = "140px";
  inp.maxLength = 10;
  ctl.append(el("span", "ctl-label", "date ="), inp, el("span", "muted", "YYYY-MM-DD"));
  const pre = el("div", "controls");
  CASES.forEach((v) => {
    const c = el("button", "chip", v);
    c.title = `official freeCodeCamp case (${NAMES[parseDay(v) ?? 0]})`;
    c.addEventListener("click", () => {
      inp.value = v;
      render();
    });
    pre.append(c);
  });
  const out = el("div");
  host.append(ctl, pre, out);
  inp.addEventListener("input", render);
  render();

  function render() {
    const s = inp.value.trim();
    out.innerHTML = "";
    const day = parseDay(s);
    if (day === null) return invalid(out, s);
    const ans = answerFor(day);
    const want = WANT[s];
    const wrap = el("div", "iw-wrap");

    const line = el("div", "result-line");
    line.append(
      el(
        "span",
        `badge ${want === undefined || want === ans ? "ok" : "no"}`,
        `daysUntilWeekend("${esc(s)}") → "${esc(ans)}"`,
      ),
    );
    if (want !== undefined)
      line.append(el("span", "more", "matches freeCodeCamp's expected output"));
    wrap.append(line);

    // Monday first, so the weekend sits together on the right. `pos` is a 0..6 column; JS day 0 (Sunday) is column 6.
    const week = el("div", "iw-week");
    const cur = (day + 6) % 7;
    for (let pos = 0; pos < 7; pos++) {
      const jsDay = (pos + 1) % 7;
      const isWeekend = pos >= 5;
      let cls = "iw-d" + (isWeekend ? " wk" : "");
      let mark = "";
      if (pos === cur) {
        cls += " cur";
        mark = "here";
      } else if (cur < 5 && pos > cur && pos <= 5) {
        cls += pos === 5 ? " sat" : " go";
        mark = String(pos - cur);
      }
      week.append(el("div", cls, `${(NAMES[jsDay] ?? "").slice(0, 3)}<i>${mark}</i>`));
    }
    wrap.append(week);

    const wrong = answerFor(nyDay(day));
    const hot = wrong !== ans;
    wrap.append(
      el(
        "div",
        `iw-r${hot ? " hot" : ""}`,
        `<code class='inl'>new Date("${esc(s)}").getDay()</code> in New York (UTC−5) reads <b>${NAMES[nyDay(day)]}</b> → "${esc(wrong)}"${hot ? " ✗" : " (the same text here, by luck)"}`,
      ),
    );
    wrap.append(el("div", "note", noteFor(day)));
    out.append(wrap);
  }
}

// ── STEP — read the weekday in UTC, then branch ──────────────────────────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">daysUntilWeekend</span>(<span class="tok" data-t="arg">dateString</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> <span class="tok" data-t="day">day = <span class="k">new</span> <span class="fn">Date</span>(dateString).<span class="fn">getUTCDay</span>()</span>;  <span class="cm">// 0 = Sunday ... 6 = Saturday</span>`,
  },
  {
    ln: 3,
    html: `  <span class="k">if</span> (<span class="tok" data-t="test">day === 0 || day === 6</span>) {`,
  },
  {
    ln: 4,
    html: `    <span class="k">return</span> <span class="tok" data-t="wk"><span class="st">"It's the weekend!"</span></span>;`,
  },
  { ln: 5, html: `  }` },
  {
    ln: 6,
    html: `  <span class="k">const</span> <span class="tok" data-t="days">days = 6 - day</span>;  <span class="cm">// Saturday is day 6</span>`,
  },
  {
    ln: 7,
    html: `  <span class="k">const</span> <span class="tok" data-t="unit">unit = days === 1 ? <span class="st">"day"</span> : <span class="st">"days"</span></span>;`,
  },
  {
    ln: 8,
    html: `  <span class="k">return</span> <span class="tok" data-t="ret"><span class="st">\`\${days} \${unit} until the weekend.\`</span></span>;`,
  },
  { ln: 9, html: `}` },
];

const badStep = (s: string): DbgStep[] => [
  {
    line: 2,
    note: `<b>"${esc(s.trim())}"</b> is not a valid YYYY-MM-DD date (a day that exists in that month), so there is nothing to trace. Pick a chip.`,
    done: true,
    result: "invalid",
    frames: [{ title: `daysUntilWeekend("${esc(s.trim())}")`, vars: {}, changed: [], structs: [] }],
  },
];

function trace(input: string): DbgStep[] {
  const s = input.trim();
  const day = parseDay(s);
  if (day === null) return badStep(input);
  const ans = answerFor(day);
  const weekend = day === 0 || day === 6;
  const days = 6 - day;
  const unit = days === 1 ? "day" : "days";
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
    const vars: Record<string, unknown> = { dateString: `"${s}"` };
    if (line >= 2) vars["day"] = `${day} (${NAMES[day]})`;
    if (line >= 6) vars["days"] = days;
    if (line >= 7) vars["unit"] = `"${unit}"`;
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? ans : undefined,
      frames: [
        {
          title: `daysUntilWeekend("${s}")`,
          vars,
          changed: x.changed ?? [],
          structs: [],
          ret: x.done ? { value: ans } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `Count the days from <b>${s}</b> to the next Saturday, using only the digits of the date: no clock, no local time zone.`,
    { focus: "arg" },
  );
  S(
    2,
    `<code class='inl'>new Date("${s}")</code> parses a date-only string as <b>midnight UTC</b>, and <code class='inl'>getUTCDay()</code> reads that instant back in UTC, so the zone cancels out: <b>${day}</b>, a ${NAMES[day]}. (<code class='inl'>getDay()</code> would read it in local time, and west of Greenwich that is still ${NAMES[nyDay(day)]}.)`,
    { focus: "day", changed: ["day"] },
  );
  S(
    3,
    weekend
      ? `<b>${day} is ${day === 0 ? "Sunday" : "Saturday"}</b>, one of the two weekend days, so the test is true. This check goes first because 6 - 0 would be 6, a Sunday does not wait six days.`
      : `<b>${day}</b> is neither 0 (Sunday) nor 6 (Saturday), so it is a weekday and the test is false: there are days left to count.`,
    { focus: "test", eval: { expr: `${day} === 0 || ${day} === 6`, val: weekend } },
  );
  if (weekend) {
    S(
      4,
      `The weekend has already started, so the answer is the message, not a count: <b>"It's the weekend!"</b>.`,
      { focus: "wk", done: true },
    );
    return steps;
  }
  S(
    6,
    `Saturday is day 6 and today is day ${day}, so <b>6 - ${day} = ${days}</b> days until the weekend.`,
    { focus: "days", changed: ["days"] },
  );
  S(
    7,
    days === 1
      ? `<b>days === 1</b>: this is Friday, the only day with exactly one to go, so the unit is the singular <b>"day"</b>.`
      : `${days} is not 1, so the unit is the plural <b>"days"</b>. Only Friday ever gets the singular.`,
    { focus: "unit", changed: ["unit"] },
  );
  S(8, `Put the count and the unit into the sentence: <b>"${ans}"</b>.`, {
    focus: "ret",
    done: true,
  });
  return steps;
}

export default {
  n: 96,
  id: "is-it-the-weekend",
  title: "Is It the Weekend?",
  dates: ["2025-11-14"],
  statement: `Given a date in the format <code class="inl">"YYYY-MM-DD"</code>, return the number of days left until the weekend. The weekend starts on Saturday. If the given date is Saturday or Sunday, return <code class="inl">"It's the weekend!"</code>. Otherwise return <code class="inl">"X days until the weekend."</code>, where <code class="inl">X</code> is the number of days until Saturday, using <code class="inl">"day"</code> instead of <code class="inl">"days"</code> when <code class="inl">X</code> is 1. Make sure the calculation ignores your local timezone. <span class="rule">Example: <code class="inl">daysUntilWeekend("2025-11-14")</code> → <code class="inl">"1 day until the weekend."</code> (a Friday).</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(1)",
      approach: `Read the weekday with <code class='inl'>new Date(dateString).getUTCDay()</code> (0 is Sunday, 6 is Saturday). 0 and 6 are the weekend; any other day <code class='inl'>d</code> is <code class='inl'>6 - d</code> days from Saturday, and only Friday (1 to go) is singular. The word <b>UTC</b> is the whole timezone requirement: a date-only string parses as midnight UTC, and <code class='inl'>getDay()</code> would read that instant in local time, so west of Greenwich it names the day before. The red line scores that shortcut for a New York clock on the same date: it is wrong for every day but Sunday, where it lands on the weekend message by luck. The six chips are the official cases; type any real date.`,
      code: `// Read the weekday in UTC (a date-only string parses as midnight UTC), then count to Saturday.
function daysUntilWeekend(dateString: string): string {
  const day = new Date(dateString).getUTCDay(); // 0 = Sunday ... 6 = Saturday
  if (day === 0 || day === 6) return "It's the weekend!";
  const days = 6 - day;
  return \`\${days} \${days === 1 ? "day" : "days"} until the weekend.\`;
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `Parse, read the weekday in UTC, test for the weekend, then count and pick the unit. The default is <b>2026-09-07</b> (a Monday: 5 days). <b>2025-11-14</b> is the Friday where the unit flips to singular, and <b>2025-12-06</b> and <b>2026-11-29</b> are the two weekend days, which return at the test and never reach the count. All six are the official cases. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            type: "text",
            label: "date =",
            value: CASES[4] ?? "",
            presets: CASES,
            hint: `YYYY-MM-DD; all ${OFFICIAL} presets are official`,
          },
        }),
    },
  ],
} satisfies Challenge;
