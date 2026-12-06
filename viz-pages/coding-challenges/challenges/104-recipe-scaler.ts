// #104 · Recipe Scaler — scale the number, carry the words, and clean the float.
// Each ingredient is "quantity unit name". Only the first token is a number, so split on spaces, scale that one
// token and join the rest back untouched: the unit is never converted ("2 C" stays cups) and a multi-word name
// such as "All-purpose Flour" survives because everything after the quantity is carried as it came.
// The trap is the last sentence of the statement, "do not include any trailing zeros". Number -> string already
// drops them (String(3) is "3", not "3.0"), so the only thing to guard is the float itself: 0.1 * 3 is
// 0.30000000000000004 in binary floating point. Number((q * scale).toPrecision(12)) rounds the noise off at 12
// significant digits and changes no real quantity (1.125 stays 1.125).
// All four official cases happen to be exact in floating point (1.5*2, 1*1.5, 3*0.5, 0.5*2.5 are all sums of
// powers of two), so a bare q * scale passes the whole official set. The demo's rule toggle shows that, and shows
// the rule that does fail the grader: toFixed(2) writes "4.00 C Flour". The float-noise case (case 5) is ours;
// it is the one input where "raw product" and "cleaned product" visibly part ways.
// ONE approach, deliberately. A reduce or a regex replace of the leading number is the same split-scale-join
// respelled, and there is no wasteful variant that is not also wrong (CONTRIBUTING Tier 3 §1-§2).
import { el, esc, mountDebugger, must } from "./lib/shared.js";
import type { Challenge, DbgStep, DbgStruct } from "./lib/shared.js";

// The 4 official freeCodeCamp cases in the grader's order, then one of ours.
//   1 ["2 C Flour", "1.5 T Sugar"] x 2        a whole and a fractional quantity, both scale to whole numbers
//   2 ["4 T Flour", "1 C Milk", ...] x 1.5     a fractional scale, one result keeps its ".5"
//   3 ["3 C Milk", "2 C Oats"] x 0.5           scaling DOWN, "1 C Oats" has no ".0"
//   4 eight ingredients x 2.5                  multi-word names, and 0.5 x 2.5 = 1.25
//   5 ["0.1 C Vanilla", "0.2 T Salt"] x 3      ours: 0.1*3 and 0.2*3 are not exact in floating point
const CASES: { items: string[]; scale: number; want?: string[] }[] = [
  { items: ["2 C Flour", "1.5 T Sugar"], scale: 2, want: ["4 C Flour", "3 T Sugar"] },
  {
    items: ["4 T Flour", "1 C Milk", "2 T Oil"],
    scale: 1.5,
    want: ["6 T Flour", "1.5 C Milk", "3 T Oil"],
  },
  { items: ["3 C Milk", "2 C Oats"], scale: 0.5, want: ["1.5 C Milk", "1 C Oats"] },
  {
    items: [
      "2 C All-purpose Flour",
      "1 t Baking Soda",
      "1 t Salt",
      "1 C Butter",
      "0.5 C Sugar",
      "0.5 C Brown Sugar",
      "1 t Vanilla Extract",
      "2 C Chocolate Chips",
    ],
    scale: 2.5,
    want: [
      "5 C All-purpose Flour",
      "2.5 t Baking Soda",
      "2.5 t Salt",
      "2.5 C Butter",
      "1.25 C Sugar",
      "1.25 C Brown Sugar",
      "2.5 t Vanilla Extract",
      "5 C Chocolate Chips",
    ],
  },
  { items: ["0.1 C Vanilla", "0.2 T Salt"], scale: 3 },
];
const OFFICIAL = 4; // CASES[0..3] are freeCodeCamp's; the rest are ours.

// Three ways to turn the product back into text. Only the first is correct on every input.
const clean = (x: number) => String(Number(x.toPrecision(12)));
const MODES = [
  { label: "cleaned product (solution)", fmt: clean },
  { label: "raw q × scale", fmt: String },
  { label: "toFixed(2)", fmt: (x: number) => x.toFixed(2) },
];
type Mode = (typeof MODES)[number];
const BEST = must(MODES[0]);

const parts = (item: string): { qty: string; rest: string[] } => {
  const [qty = "", ...rest] = item.split(" ");
  return { qty, rest };
};
const scaleItem = (item: string, k: number, m: Mode) => {
  const { qty, rest } = parts(item);
  return [m.fmt(Number(qty) * k), ...rest].join(" ");
};
const scaleRecipe = (items: string[], k: number, m: Mode = BEST) =>
  items.map((it) => scaleItem(it, k, m));

const q = (s: string) => JSON.stringify(s);
const qa = (a: string[]) => `[${a.map(q).join(", ")}]`;
const label = (c: { items: string[]; scale: number }) =>
  `${c.items.length > 2 ? `${c.items[0]}, … (${c.items.length})` : c.items.join(", ")} × ${c.scale}`;

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .rcs-wrap { display:flex; flex-direction:column; gap:11px; }
    .rcs-chip { white-space:pre; }
    .rcs-in { display:flex; flex-wrap:wrap; gap:10px; align-items:flex-start; }
    .rcs-in textarea { width:300px; min-height:92px; font:13px var(--mono); background:var(--panel-2); color:var(--text); border:1px solid var(--border); border-radius:8px; padding:7px 9px; }
    .rcs-rows { display:flex; flex-direction:column; gap:5px; }
    .rcs-row { display:grid; grid-template-columns:minmax(0,1fr) 22px minmax(0,1fr) 150px; align-items:center; gap:10px; padding:5px 10px; border:1px solid var(--border); border-radius:9px; background:var(--panel-2); }
    .rcs-row.noisy { border-color:var(--warn); border-style:dashed; }
    .rcs-row.bad { border-color:var(--danger); background:color-mix(in srgb, var(--danger) 10%, transparent); }
    .rcs-t { font:700 13px var(--mono); white-space:pre; overflow:hidden; text-overflow:ellipsis; }
    .rcs-q { color:var(--accent); }
    .rcs-arrow { color:var(--muted); text-align:center; }
    .rcs-math { font:11px var(--mono); color:var(--muted); }
    .rcs-math b { color:var(--warn); }
    .rcs-cmp { font:12px var(--sans); color:var(--muted); padding:5px 10px; border:1px dashed var(--border); border-radius:8px; }
    .rcs-cmp b { font-family:var(--mono); color:var(--text); }
    .rcs-cmp.split { color:var(--danger); border-color:var(--danger); border-style:solid; background:color-mix(in srgb, var(--danger) 10%, transparent); }
    @media (max-width:640px) { .rcs-row { grid-template-columns:minmax(0,1fr); } .rcs-arrow { display:none; } }
  `,
    ),
  );
}

function mount(host: HTMLElement) {
  ensureStyle();
  let mode = 0;

  const ctl = el("div", "rcs-in");
  const area = el("textarea");
  const num = el("input");
  num.type = "number";
  num.step = "any";
  num.style.width = "90px";
  const left = el("div", "controls");
  left.append(el("span", "ctl-label", "ingredients, one per line ="), area);
  const right = el("div", "controls");
  right.append(el("span", "ctl-label", "scale ="), num);
  ctl.append(left, right);

  // Chips come off CASES, so a case added there can never go unreachable here.
  const pre = el("div", "controls");
  const load = (c: (typeof CASES)[number]) => {
    area.value = c.items.join("\n");
    num.value = String(c.scale);
    render();
  };
  CASES.forEach((c, i) => {
    const b = el("button", "chip rcs-chip", esc(label(c)));
    b.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    b.addEventListener("click", () => load(c));
    pre.append(b);
  });

  const mod = el("div", "controls");
  mod.append(el("span", "ctl-label", "number → text"));
  const modChips = MODES.map((m, i) => {
    const c = el("button", "chip" + (i ? " bad" : " good"), m.label);
    c.addEventListener("click", () => {
      mode = i;
      render();
    });
    mod.append(c);
    return c;
  });

  const out = el("div");
  host.append(ctl, pre, mod, out);
  area.addEventListener("input", render);
  num.addEventListener("input", render);
  load(CASES[4] ?? CASES[0] ?? { items: [], scale: 1 });

  function render() {
    modChips.forEach((c, i) => {
      c.classList.toggle("on", i === mode);
    });
    const m = MODES[mode] ?? MODES[0];
    const items = area.value.split("\n").filter((l) => l.trim() !== "");
    const k = Number(num.value);
    const result = scaleRecipe(items, k, m);
    const want = scaleRecipe(items, k);
    const official = CASES.find((c) => c.want && c.scale === k && qa(c.items) === qa(items))?.want;
    const ok = qa(result) === qa(official ?? want);

    out.innerHTML = "";
    const wrap = el("div", "rcs-wrap");
    const line = el("div", "result-line");
    line.append(
      el(
        "span",
        `badge ${ok ? "ok" : "no"}`,
        `scaleRecipe(${esc(qa(items))}, ${esc(String(k))}) → ${esc(qa(result))}`,
      ),
    );
    if (official)
      line.append(
        el(
          "span",
          "rcs-cmp" + (ok ? "" : " split"),
          ok
            ? `matches freeCodeCamp's expected result`
            : `freeCodeCamp expects <b>${esc(qa(official))}</b> — this rule fails the grader`,
        ),
      );
    else if (!ok)
      line.append(el("span", "rcs-cmp split", `the solution returns <b>${esc(qa(want))}</b>`));
    wrap.append(line);

    const rows = el("div", "rcs-rows");
    let noisy = 0;
    items.forEach((it, i) => {
      const { qty, rest } = parts(it);
      const prod = Number(qty) * k;
      const dirty = String(prod) !== clean(prod);
      if (dirty) noisy++;
      const good = result[i] === want[i];
      rows.append(
        el(
          "div",
          "rcs-row" + (good ? (dirty ? " noisy" : "") : " bad"),
          `<span class="rcs-t"><span class="rcs-q">${esc(qty)}</span> ${esc(rest.join(" "))}</span>` +
            `<span class="rcs-arrow">→</span>` +
            `<span class="rcs-t"><span class="rcs-q">${esc(result[i]?.split(" ")[0] ?? "")}</span> ${esc(rest.join(" "))}</span>` +
            `<span class="rcs-math">${esc(qty)} × ${esc(String(k))} = ${dirty ? `<b>${esc(String(prod))}</b>` : esc(String(prod))}</span>`,
        ),
      );
    });
    wrap.append(rows);
    wrap.append(el("div", "note", noteFor(items.length, k, mode, noisy, ok)));
    out.append(wrap);
  }
}

// What did THIS input exercise? Every branch names a different rule.
function noteFor(n: number, k: number, mode: number, noisy: number, ok: boolean) {
  if (n === 0 || !Number.isFinite(k))
    return `Nothing to scale yet: add an ingredient per line and a number for the scale. An empty list returns <code class='inl'>[]</code>, because the loop never runs.`;
  if (mode === 2)
    return `<code class='inl'>toFixed(2)</code> always writes two decimals, so <b>4</b> becomes <b>"4.00"</b> and the grader's <code class='inl'>"4 C Flour"</code> is missed. This is exactly the trailing zero the statement forbids; converting through <code class='inl'>Number</code> is what drops it.`;
  if (mode === 1)
    return noisy && !ok
      ? `<b>${noisy}</b> product${noisy === 1 ? " is" : "s are"} not exact in binary floating point (the amber, dashed rows), so the raw product prints its noise: <code class='inl'>0.1 × 3</code> is <code class='inl'>0.30000000000000004</code>. All four official cases dodge this because their numbers are sums of powers of two, which is why a bare <code class='inl'>q * scale</code> passes the grader and still ships a bug.`
      : `Every product here is exact in floating point, so the raw product and the cleaned one print the same and the grader cannot tell them apart. The difference is invisible until a quantity like 0.1 or 0.2 meets a scale like 3: click <code class='inl'>0.1 C Vanilla, … (2) × 3</code>.`;
  if (noisy)
    return `<b>${noisy}</b> product${noisy === 1 ? "" : "s"} carry floating-point noise (amber dashed rows: <code class='inl'>0.1 × 3 = 0.30000000000000004</code>). <code class='inl'>toPrecision(12)</code> rounds it away at 12 significant digits, and <code class='inl'>Number()</code> then drops any trailing zeros, so the line prints <b>0.3</b>. No real recipe quantity has more than 12 digits, so nothing true is rounded off.`;
  return `Each line splits on spaces: the first token is the quantity, everything after it is carried untouched, so units are never converted and multi-word names keep their spaces. The product goes through <code class='inl'>Number</code>, so <code class='inl'>3.0</code> prints as <b>3</b>. Flip to <b>raw q × scale</b>: it gives the same answer here, which is why it sneaks past the official tests. Click the last chip to see it fail.`;
}

// ── STEP — one ingredient per pass ──────────────────────────────────────────
const tok = (t: string, html: string) => `<span class="tok" data-t="${t}">${html}</span>`;
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">scaleRecipe</span>(${tok("arg", "ingredients, scale")}) {`,
  },
  { ln: 2, html: `  <span class="k">const</span> ${tok("out", "out = []")};` },
  {
    ln: 3,
    html: `  <span class="k">for</span> (<span class="k">const</span> ${tok("item", "item")} <span class="k">of</span> ingredients) {`,
  },
  {
    ln: 4,
    html: `    <span class="k">const</span> ${tok("split", "[qty, ...rest] = item.<span class='fn'>split</span>(<span class='st'>\" \"</span>)")};`,
  },
  {
    ln: 5,
    html: `    <span class="k">const</span> ${tok("scaled", "scaled = <span class='fn'>Number</span>((<span class='fn'>Number</span>(qty) * scale).<span class='fn'>toPrecision</span>(12))")};`,
  },
  {
    ln: 6,
    html: `    out.<span class="fn">push</span>(${tok("push", "[scaled, ...rest].<span class='fn'>join</span>(<span class='st'>\" \"</span>)")});`,
  },
  { ln: 7, html: `  }` },
  { ln: 8, html: `  <span class="k">return</span> ${tok("ret", "out")};` },
  { ln: 9, html: `}` },
];

// The step-through takes one string: "item; item; item @ scale".
const parseInput = (s: string): { items: string[]; k: number } | null => {
  const at = s.lastIndexOf("@");
  if (at < 0) return null;
  const k = Number(s.slice(at + 1).trim());
  const items = s
    .slice(0, at)
    .split(";")
    .map((x) => x.trim())
    .filter(Boolean);
  return Number.isFinite(k) && s.slice(at + 1).trim() !== "" ? { items, k } : null;
};
const encode = (c: { items: string[]; scale: number }) => `${c.items.join("; ")} @ ${c.scale}`;

const badStep = (s: string): DbgStep[] => [
  {
    line: 1,
    note: `<b>"${esc(s.trim())}"</b> is not <code class='inl'>item; item @ scale</code>: list the ingredients separated by semicolons, then <code class='inl'>@</code> and a number. Pick a chip.`,
    done: true,
    result: "invalid",
    frames: [{ title: `scaleRecipe(${esc(s.trim())})`, vars: {}, changed: [], structs: [] }],
  },
];

function trace(input: string): DbgStep[] {
  const p = parseInput(input);
  if (!p) return badStep(input);
  const { items, k } = p;
  const steps: DbgStep[] = [];
  let item: string | null = null,
    qty = "",
    rest: string[] = [],
    scaled = 0;
  const out: string[] = [];

  const S = (
    line: number,
    note: string,
    x: {
      focus?: string | undefined;
      changed?: string[] | undefined;
      eval?: { expr: string; val: boolean } | undefined;
      done?: boolean | undefined;
    } = {},
  ) => {
    const vars: Record<string, unknown> = { scale: k };
    if (line >= 2) vars["out"] = qa(out); // `const out` is line 2
    if (item !== null) vars["item"] = q(item); // only while the loop body is running
    if (item !== null && line >= 4) {
      vars["qty"] = q(qty); // `const [qty, ...rest]` is line 4
      vars["rest"] = qa(rest);
    }
    if (item !== null && line >= 5) vars["scaled"] = scaled; // `const scaled` is line 5
    const structs: DbgStruct[] = [{ label: "ingredients", items: items.map((i) => q(i)) }];
    if (line >= 2) structs.push({ label: "out", items: out.map((i) => q(i)), newest: line === 6 });
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? qa(out) : undefined,
      frames: [
        {
          title: `scaleRecipe(${qa(items)}, ${k})`,
          vars,
          changed: x.changed ?? [],
          structs,
          ret: x.done ? { value: qa(out) } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `A list of <code class='inl'>"quantity unit name"</code> strings and a scale come in; the same list, scaled, goes out, in the same order. Only the <b>first token</b> is a number, so that is the only thing to change. Everything after it (the unit and the name) is carried across untouched, which is how "do not convert any units" is met without any code for it.`,
    { focus: "arg" },
  );
  S(
    2,
    `<code class='inl'>out</code> starts empty and will hold one scaled line per ingredient, so the order of the input is kept for free.`,
    { focus: "out", changed: ["out"] },
  );

  items.forEach((it, i) => {
    item = it;
    const sp = parts(it);
    qty = sp.qty;
    rest = sp.rest;
    S(
      3,
      `Ingredient <b>${i + 1}</b> of ${items.length}: <b>${esc(q(it))}</b>. One line at a time, because each one is scaled independently of the others.`,
      { focus: "item", changed: ["item"] },
    );
    S(
      4,
      `Split on spaces: <b>qty = ${esc(q(qty))}</b>, <b>rest = ${esc(qa(rest))}</b>. The rest-spread keeps a multi-word name together${rest.length > 2 ? ` (here <b>${esc(rest.slice(1).join(" "))}</b> is the name)` : ""}, so only the first token is ever read as a number.`,
      { focus: "split", changed: ["qty", "rest"] },
    );
    const prod = Number(qty) * k;
    scaled = Number(prod.toPrecision(12));
    const dirty = String(prod) !== String(scaled);
    S(
      5,
      `<b>${esc(qty)} × ${k} = ${esc(String(prod))}</b>${dirty ? ` in floating point, which is <i>not</i> the number we mean. <code class='inl'>toPrecision(12)</code> rounds the noise off and <code class='inl'>Number</code> reads it back as <b>${scaled}</b>.` : `, already exact. <code class='inl'>toPrecision(12)</code> then <code class='inl'>Number</code> changes nothing, but it would have caught noise like 0.1 × 3.`} Converting to a number is also what removes trailing zeros: <b>${scaled}</b> prints without a ".0".`,
      { focus: "scaled", changed: ["scaled"] },
    );
    out.push([scaled, ...rest].join(" "));
    S(
      6,
      `Put the scaled number back in front of the untouched rest: <b>${esc(q(out.at(-1) ?? ""))}</b>. The unit <b>${esc(rest[0] ?? "")}</b> was never touched.`,
      { focus: "push", changed: ["out"] },
    );
  });
  item = null;

  S(
    8,
    `<b>Return ${esc(qa(out))}.</b> ${items.length} ingredient${items.length === 1 ? "" : "s"}, ${items.length} pass${items.length === 1 ? "" : "es"}: the work is linear in the number of lines and nothing is sorted or searched.`,
    { focus: "ret", done: true },
  );
  return steps;
}

export default {
  n: 104,
  id: "recipe-scaler",
  title: "Recipe Scaler",
  dates: ["2025-11-22"],
  statement: `Given an array of recipe ingredients and a number to scale the recipe, return an array with the quantities scaled accordingly. Each item is a string in the format <code class="inl">"quantity unit ingredient"</code>, for example <code class="inl">"2 C Flour"</code>. Scale the quantity by the given number, <b>do not include any trailing zeros</b>, and <b>do not convert any units</b>. Return the scaled items in the same order they are given. <span class="rule">Example: <code class="inl">scaleRecipe(["2 C Flour", "1.5 T Sugar"], 2)</code> → <code class="inl">["4 C Flour", "3 T Sugar"]</code>.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(n) — one pass",
      approach: `Split each line on spaces, scale the <b>first token</b>, and join the rest back untouched: the unit is never converted and a name like <b>All-purpose Flour</b> keeps its words. Number-to-text drops trailing zeros by itself (<code class='inl'>String(3)</code> is <code class='inl'>"3"</code>), so the one thing left to guard is floating-point noise: <code class='inl'>0.1 × 3</code> is <code class='inl'>0.30000000000000004</code>, and <code class='inl'>Number(x.toPrecision(12))</code> cleans it without rounding any real quantity. The four official cases are all exact in floating point, so a bare <code class='inl'>q * scale</code> passes them too; the rule toggle shows that, and shows that <code class='inl'>toFixed(2)</code> does <i>not</i> (it writes <b>"4.00 C Flour"</b>). Cases 1 to 4 are freeCodeCamp's; case 5 (<b>0.1 C Vanilla, 0.2 T Salt × 3</b>) is ours, the input where the raw product and the cleaned product part ways. Edit the lines or the scale to try your own.`,
      code: `// Scale only the leading number; carry the unit and name across untouched.
// toPrecision(12) rounds off floating-point noise (0.1 * 3 = 0.30000000000000004),
// and Number() drops trailing zeros ("3.00000000000" -> 3).
function scaleRecipe(ingredients: string[], scale: number): string[] {
  const out: string[] = [];
  for (const item of ingredients) {
    const [qty = "", ...rest] = item.split(" ");
    const scaled = Number((Number(qty) * scale).toPrecision(12));
    out.push([scaled, ...rest].join(" "));
  }
  return out;
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `The loop unrolled, one ingredient per pass, split, scale and push on separate lines. Type <code class='inl'>item; item @ scale</code>, or pick a chip: the first four are the official cases (the last one has eight ingredients, so its trace is long) and the fifth, <b>0.1 C Vanilla; 0.2 T Salt @ 3</b>, is ours. On that one, line 5 shows <b>0.1 × 3 = 0.30000000000000004</b> and the cleanup turning it into <b>0.3</b>. Watch line 4 on <b>2 C All-purpose Flour</b>: the rest-spread keeps both words of the name together. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            type: "text",
            label: "items @ scale =",
            value: encode(CASES[4] ?? { items: [], scale: 1 }),
            presets: CASES.map(encode),
            hint: "items separated by ;",
          },
        }),
    },
  ],
} satisfies Challenge;
