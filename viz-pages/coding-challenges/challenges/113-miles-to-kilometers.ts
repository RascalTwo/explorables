// #113 · Miles to Kilometers — round on the number: toFixed(2) returns a string "33.80".
// Multiply by 1.60934, then round to hundredths. The trap is the tool: miles.toFixed(2) rounds correctly but returns a
// STRING, "33.80" for 21 miles, and the grader compares numbers strictly, so it fails all 5 official cases, including
// the ones whose digits look right. Rounding on the number (Math.round(km * 100) / 100) gives 33.8 directly: a number
// has no trailing zeros to remove, so the statement's "remove unnecessary zeros" rule is satisfied for free.
// 0.621371 miles is the official case that shows it best: 1.0000002 km rounds to 1, not "1.00".
// ONE approach, deliberately. Number(km.toFixed(2)) is the same rounding spelled through a string and back, with the same
// answer on every official case and no cost difference to show (CONTRIBUTING Tier 3 §2). The demo shows it as a second readout.
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

const KM_PER_MILE = 1.60934;

// Demo input: any non-negative number of miles.
//   1  21  3.5  0  0.621371   the 5 official freeCodeCamp cases, in the grader's order (1: rounds up; 21: rounds up into
//                             a trailing zero, 33.80 → 33.8; 3.5: rounds down; 0: nothing to convert; 0.621371: lands a
//                             hair over 1 km and loses both decimals)
//   0.002                     ours: a real distance that rounds to 0 km, because 3.2 m is under half a hundredth
const CASES = [1, 21, 3.5, 0, 0.621371, 0.002];
const OFFICIAL = 5; // CASES[0..4] are freeCodeCamp's; the rest are ours.
const WANT = [1.61, 33.8, 5.63, 0, 1];

const convertToKm = (miles: number): number => Math.round(miles * KM_PER_MILE * 100) / 100;

function parseMiles(s: string): number | null {
  const t = s.trim();
  if (!/^\d+(?:\.\d+)?$|^\.\d+$/u.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) && n <= 1e9 ? n : null;
}

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .mtk-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .mtk-pipe { display:grid; grid-template-columns:max-content minmax(0,1fr); gap:6px 14px; align-items:baseline; font:13px var(--mono); padding:10px 12px; border:1px solid var(--border); border-radius:9px; background:var(--panel-2); }
    .mtk-pipe .k { color:var(--muted); }
    .mtk-pipe .v { color:var(--text); overflow-wrap:anywhere; }
    .mtk-pipe .v b { color:var(--accent); }
    .mtk-bars { display:flex; flex-direction:column; gap:6px; }
    .mtk-bar { display:grid; grid-template-columns:44px minmax(0,1fr); align-items:center; gap:8px; font:12px var(--mono); color:var(--muted); }
    .mtk-bar i { display:block; height:14px; border-radius:4px; min-width:2px; }
    .mtk-bar.mi i { background:var(--c2); }
    .mtk-bar.km i { background:var(--c1); }
    .mtk-cmp { display:flex; flex-wrap:wrap; gap:8px; }
    .mtk-r { font:12px var(--mono); padding:5px 10px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); }
    .mtk-r.ok { border-color:var(--good); color:var(--good); }
    .mtk-r.bad { border-color:var(--danger); color:var(--danger); }
    .mtk-r b { color:var(--text); }
  `,
    ),
  );
}

// What did THIS input exercise?
function noteFor(miles: number, raw: number, km: number) {
  const fixed = raw.toFixed(2);
  if (miles === 0)
    return `Zero miles is zero kilometres. <code class='inl'>Math.round(0)</code> is <b>0</b>, so nothing is rounded and the grader's <code class='inl'>0</code> matches.`;
  if (km === 0)
    return `A real distance, but <b>${raw}</b> km is under half a hundredth (0.005), so it rounds to <b>0</b>. The statement asks for two decimals, and at two decimals this distance is nothing.`;
  if (Number.isInteger(km))
    return `<b>${raw}</b> rounds to <b>${fixed}</b>: both decimals are zeros, so the number is <b>${km}</b>. Returning <code class='inl'>"${fixed}"</code> would be the exact "unnecessary zeros" the statement forbids.`;
  if (fixed.endsWith("0"))
    return `<b>${raw}</b> rounds to <b>${fixed}</b>, and the last zero adds nothing: as a number it is <b>${km}</b>. Rounding on the number gives that directly; <code class='inl'>toFixed</code> would keep the zero.`;
  return `<b>${raw}</b> rounds ${km > raw ? "up" : "down"} to <b>${km}</b>: the third decimal is ${Math.floor(raw * 1000) % 10}, so the hundredths ${km > raw ? "go up by one" : "stay"}. No trailing zero here, so even a string would read the same, but it would still be a string.`;
}

// ── DEMO — the conversion, the rounding, and the tempting string ─────────────
function mount(host: HTMLElement) {
  ensureStyle();
  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "text";
  inp.inputMode = "decimal";
  inp.value = String(CASES[1]);
  inp.style.width = "110px";
  ctl.append(el("span", "ctl-label", "miles ="), inp, el("span", "muted", "any number ≥ 0"));
  const pre = el("div", "controls");
  CASES.forEach((v, i) => {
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
    out.innerHTML = "";
    const miles = parseMiles(inp.value);
    if (miles === null) {
      const line = el("div", "result-line");
      line.append(el("span", "badge no", `"${esc(inp.value.trim())}" is not a distance`));
      line.append(el("span", "more", "needs a non-negative number, like 3.5"));
      out.append(line);
      return;
    }
    const raw = miles * KM_PER_MILE;
    const km = convertToKm(miles);
    const wrap = el("div", "mtk-wrap");

    const line = el("div", "result-line");
    const at = CASES.indexOf(miles);
    const official = at >= 0 && at < OFFICIAL;
    line.append(
      el(
        "span",
        `badge ${!official || WANT[at] === km ? "ok" : "no"}`,
        `convertToKm(${miles}) → ${km}`,
      ),
    );
    if (official) line.append(el("span", "more", "matches freeCodeCamp's expected output"));
    wrap.append(line);

    wrap.append(
      el(
        "div",
        "mtk-pipe",
        `<span class="k">miles × 1.60934</span><span class="v">${raw}</span>` +
          `<span class="k">× 100</span><span class="v">${raw * 100}</span>` +
          `<span class="k">Math.round</span><span class="v">${Math.round(raw * 100)}</span>` +
          `<span class="k">÷ 100</span><span class="v"><b>${km}</b></span>`,
      ),
    );

    const top = Math.max(raw, miles, 1e-9);
    wrap.append(
      el(
        "div",
        "mtk-bars",
        `<div class="mtk-bar mi"><span>mi</span><i style="width:${(miles / top) * 100}%"></i></div>` +
          `<div class="mtk-bar km"><span>km</span><i style="width:${(raw / top) * 100}%"></i></div>`,
      ),
    );

    const fixed = raw.toFixed(2);
    wrap.append(
      el(
        "div",
        "mtk-cmp",
        `<span class="mtk-r ok">Math.round(km × 100) / 100 → <b>${km}</b> (number) ✓</span>` +
          `<span class="mtk-r bad">km.toFixed(2) → <b>"${fixed}"</b> (string) ✗</span>` +
          `<span class="mtk-r ok">Number(km.toFixed(2)) → <b>${Number(fixed)}</b> ✓</span>`,
      ),
    );
    wrap.append(el("div", "note", noteFor(miles, raw, km)));
    out.append(wrap);
  }
}

// ── STEP — multiply, scale, round, scale back ────────────────────────────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">convertToKm</span>(<span class="tok" data-t="arg">miles</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> <span class="tok" data-t="km">km = miles * 1.60934</span>;`,
  },
  {
    ln: 3,
    html: `  <span class="k">const</span> <span class="tok" data-t="h">hundredths = Math.<span class="fn">round</span>(km * 100)</span>;`,
  },
  {
    ln: 4,
    html: `  <span class="k">return</span> <span class="tok" data-t="ret">hundredths / 100</span>;`,
  },
  { ln: 5, html: `}` },
];

function trace(input: string): DbgStep[] {
  const miles = parseMiles(input) ?? 0;
  const steps: DbgStep[] = [];
  const vars: Record<string, unknown> = { miles };
  const S = (
    line: number,
    note: string,
    x: { focus?: string; changed?: string[]; done?: boolean; result?: number } = {},
  ) =>
    steps.push({
      line,
      note,
      focus: x.focus,
      done: x.done,
      result: x.done ? String(x.result) : undefined,
      frames: [
        {
          title: `convertToKm(${miles})`,
          vars: { ...vars },
          changed: x.changed ?? [],
          ret: x.done ? { value: String(x.result) } : undefined,
        },
      ],
    });

  S(
    1,
    `Convert <b>${miles}</b> miles. The answer must be a <b>number</b> rounded to two decimals, with no trailing zeros.`,
    { focus: "arg" },
  );
  const km = miles * KM_PER_MILE;
  vars["km"] = km;
  S(
    2,
    `One mile is 1.60934 km, so multiply: <b>${km}</b>. That has more digits than the answer wants, so it must be rounded.`,
    { focus: "km", changed: ["km"] },
  );
  const hundredths = Math.round(km * 100);
  vars["hundredths"] = hundredths;
  S(
    3,
    `<code class='inl'>Math.round</code> only rounds to a whole number, so count in hundredths first: ${km} × 100 = ${km * 100}, which rounds to <b>${hundredths}</b>.`,
    { focus: "h", changed: ["hundredths"] },
  );
  const result = hundredths / 100;
  const fixed = km.toFixed(2);
  S(
    4,
    `Divide back: <b>${result}</b>. It is a number, so there are no zeros to strip${fixed !== String(result) ? `: <code class='inl'>toFixed(2)</code> would have returned the string <b>"${fixed}"</b>` : ""}.`,
    { focus: "ret", done: true, result },
  );
  return steps;
}

export default {
  n: 113,
  id: "miles-to-kilometers",
  title: "Miles to Kilometers",
  dates: ["2025-12-01"],
  statement: `Given a distance in miles as a number, return the equivalent distance in kilometers. The input is always a non-negative number; 1 mile equals <code class="inl">1.60934</code> kilometers. Round the result to two decimal places, and remove unnecessary trailing zeros from the rounded result. <span class="rule">Example: <code class="inl">convertToKm(21)</code> → <code class="inl">33.8</code>.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(1)",
      approach: `Multiply by 1.60934, then round to hundredths <b>on the number</b>: <code class='inl'>Math.round(km * 100) / 100</code>. The answer is a number, and a number has no trailing zeros, so <b>33.80</b> comes out as <b>33.8</b> without a separate step. The tempting <code class='inl'>km.toFixed(2)</code> rounds the same way but returns the <b>string</b> "33.80", and the grader compares numbers, so it fails every official case (red readout). <code class='inl'>Number(km.toFixed(2))</code> also works; it is the same rounding through a string, so it has no tab of its own. The five chips <b>1, 21, 3.5, 0, 0.621371</b> are the official cases; <b>0.002</b> is ours. Type any distance.`,
      code: `// Round on the number: a number has no trailing zeros, so 33.80 is already 33.8.
function convertToKm(miles: number): number {
  const km = miles * 1.60934;
  return Math.round(km * 100) / 100;
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `Four lines: multiply, scale to hundredths, round, scale back. The default is <b>21</b>, where 33.796 rounds to 33.80 and comes back as <b>33.8</b>. Try <b>0.621371</b> to land a hair over 1 km, and <b>0.002</b> for a distance that rounds to 0. The first five presets are official. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            type: "text",
            label: "miles =",
            value: String(CASES[1]),
            presets: CASES.map(String),
            hint: `any number ≥ 0; first ${OFFICIAL} presets are official`,
          },
        }),
    },
  ],
} satisfies Challenge;
