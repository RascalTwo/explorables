// #94 · Email Signature Generator — three alphabet bands pick the prefix; the rest is glue.
// Two jobs, and only one of them is a decision:
//   prefix = by the name's first letter, upper-cased:  A-I  ">>"   J-R  "--"   S-Z  "::"
//   the rest = name + ", " + title + " at " + company, concatenated exactly as the prompt spells it
// The decision is two comparisons. Letters compare in alphabet order, so "first <= 'I'" is the whole A-I band and
// "first <= 'R'" (reached only when it is not A-I) is the whole J-R band; everything else is S-Z, so no third test.
// The one trap is case: "i" (lower case, code 105) sorts AFTER "R" (82), so without the toUpperCase the name
// "irene" falls through both tests and gets "::". The official "windstorm" cannot see it ("w" lands in S-Z either way),
// so a solution that forgets toUpperCase passes all 5 official tests; case 6 (ours) is the input that exposes it.
// ONE approach, deliberately. A regex (/^[a-i]/i) or a lookup table of 26 letters is the same three-way choice
// spelled differently: same answer, same constant work, nothing on screen to watch differ (CONTRIBUTING Tier 3 §1-§3).
// Shortcut: a first character that is not a letter ("1st") is not specified; digits sort before "A", so it gets ">>".
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

// The 5 official freeCodeCamp cases in the grader's order, then three of ours.
//   1 Quinn Waverly   "Q" is in J-R: "--" (the prompt's own example)
//   2 Alice Reed      "A" is the bottom of A-I: ">>"
//   3 Tina Vaughn     "T" is in S-Z: "::", and a company with a dot
//   4 B. B.           the name is mostly punctuation, and ends in a "." right before the comma
//   5 windstorm       a lower-case first letter, in S-Z
//   6 irene Vale      ours: lower case at the top of A-I; the raw "i" sorts after "R" and would give "::"
//   7 Ray Kim         ours: "R", the last letter of J-R (the next letter, "S", changes the prefix)
//   8 Sol Park        ours: "S", the first letter of S-Z
const CASES: { name: string; title: string; company: string; want?: string }[] = [
  {
    name: "Quinn Waverly",
    title: "Founder and CEO",
    company: "TechCo",
    want: "--Quinn Waverly, Founder and CEO at TechCo",
  },
  {
    name: "Alice Reed",
    title: "Engineer",
    company: "TechCo",
    want: ">>Alice Reed, Engineer at TechCo",
  },
  {
    name: "Tina Vaughn",
    title: "Developer",
    company: "example.com",
    want: "::Tina Vaughn, Developer at example.com",
  },
  {
    name: "B. B.",
    title: "Product Tester",
    company: "AcmeCorp",
    want: ">>B. B., Product Tester at AcmeCorp",
  },
  {
    name: "windstorm",
    title: "Cloud Architect",
    company: "Atmospheronics",
    want: "::windstorm, Cloud Architect at Atmospheronics",
  },
  { name: "irene Vale", title: "Designer", company: "Pixel Works" },
  { name: "Ray Kim", title: "Analyst", company: "DataCo" },
  { name: "Sol Park", title: "Writer", company: "Inkwell" },
];
const OFFICIAL = 5; // CASES[0..4] are freeCodeCamp's; the rest are ours.

const bandOf = (first: string) => (first <= "I" ? 0 : first <= "R" ? 1 : 2);
const PREFIX = [">>", "--", "::"];
const prefixFor = (name: string) => PREFIX[bandOf(name.charAt(0).toUpperCase())] ?? "";
// The tempting shortcut: compare the first letter as typed, without folding the case.
const rawPrefix = (name: string) => PREFIX[bandOf(name.charAt(0))] ?? "";
const generateSignature = (name: string, title: string, company: string) =>
  prefixFor(name) + name + ", " + title + " at " + company;

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .esg-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .esg-abc { display:flex; flex-wrap:wrap; gap:3px; }
    .esg-l { width:24px; text-align:center; font:700 12px var(--mono); padding:4px 0; border-radius:5px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); }
    .esg-l.b0 { border-color:var(--c1); } .esg-l.b1 { border-color:var(--c2); } .esg-l.b2 { border-color:var(--c3); }
    .esg-l.on { background:var(--accent); color:var(--bg); border-color:var(--accent); }
    .esg-bands { display:flex; gap:8px; flex-wrap:wrap; font:12px var(--mono); color:var(--muted); }
    .esg-bands b { color:var(--text); }
    .esg-sig { font:700 15px var(--mono); padding:10px 12px; border-radius:8px; border:1px solid var(--border); background:var(--panel-2); word-break:break-word; }
    .esg-sig .p { color:var(--accent); } .esg-sig .n { color:var(--good); } .esg-sig .g { color:var(--muted); font-weight:400; }
    .esg-r { font:12px var(--mono); padding:5px 10px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); align-self:flex-start; }
    .esg-r.hot { border-color:var(--danger); color:var(--danger); }
    .esg-r b { color:var(--text); }
    .esg-r.hot b { color:var(--danger); }
  `,
    ),
  );
}

const quote = (s: string) => `"${s}"`;
function mount(host: HTMLElement) {
  ensureStyle();
  const field = (label: string, v: string, w: number) => {
    const i = el("input");
    i.type = "text";
    i.value = v;
    i.style.width = `${w}px`;
    return { i, label: el("span", "ctl-label", label) };
  };
  const nm = field("name =", CASES[0]?.name ?? "", 170);
  const ti = field("title =", CASES[0]?.title ?? "", 170);
  const co = field("company =", CASES[0]?.company ?? "", 150);
  const ctl = el("div", "controls");
  ctl.append(nm.label, nm.i, ti.label, ti.i, co.label, co.i);
  const pre = el("div", "controls");
  CASES.forEach((cs, i) => {
    const b = el("button", "chip", `${i + 1}`);
    b.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    b.addEventListener("click", () => {
      nm.i.value = cs.name;
      ti.i.value = cs.title;
      co.i.value = cs.company;
      render();
    });
    pre.append(b);
  });
  const out = el("div");
  host.append(ctl, pre, out);
  for (const f of [nm, ti, co]) f.i.addEventListener("input", render);
  render();

  function render() {
    const [name, title, company] = [nm.i.value, ti.i.value, co.i.value];
    const sig = generateSignature(name, title, company);
    const first = name.charAt(0).toUpperCase();
    out.innerHTML = "";
    const cs = CASES.slice(0, OFFICIAL).find(
      (c) => c.name === name && c.title === title && c.company === company,
    );
    const wrap = el("div", "esg-wrap");
    const line = el("div", "result-line");
    line.append(
      el(
        "span",
        `badge ${cs?.want === undefined || cs.want === sig ? "ok" : "no"}`,
        esc(
          `generateSignature(${quote(name)}, ${quote(title)}, ${quote(company)}) → ${quote(sig)}`,
        ),
      ),
    );
    if (cs?.want !== undefined)
      line.append(el("span", "more", "matches freeCodeCamp's expected output"));
    wrap.append(line);

    const sigEl = el("div", "esg-sig");
    sigEl.innerHTML = `<span class="p">${esc(prefixFor(name))}</span><span class="n">${esc(name)}</span><span class="g">, </span>${esc(title)}<span class="g"> at </span>${esc(company)}`;
    const abc = el("div", "esg-abc");
    for (let c = 65; c <= 90; c++) {
      const L = String.fromCodePoint(c);
      abc.append(el("span", `esg-l b${bandOf(L)}${L === first ? " on" : ""}`, L));
    }
    wrap.append(
      sigEl,
      abc,
      el(
        "div",
        "esg-bands",
        `<span><b>A-I</b> → ${esc(">>")}</span><span><b>J-R</b> → --</span><span><b>S-Z</b> → ::</span>`,
      ),
    );

    const raw = rawPrefix(name);
    const hot = raw !== prefixFor(name);
    wrap.append(
      el(
        "div",
        `esg-r${hot ? " hot" : ""}`,
        `without <b>toUpperCase()</b> the first letter <b>${esc(name.charAt(0))}</b> gives <b>${esc(raw)}</b>${hot ? " ✗" : ""}`,
      ),
      el("div", "note", noteFor(name)),
    );
    out.append(wrap);
  }
}

// What did THIS input exercise?
function noteFor(name: string) {
  const f = name.charAt(0);
  const F = f.toUpperCase();
  if (f === "")
    return "An empty name has no first letter, so the comparison has nothing to look at.";
  if (!/[A-Z]/u.test(F))
    return `<b>${esc(f)}</b> is not a letter. The prompt does not say, and digits and punctuation sort before "A", so the first test (<code class='inl'>&lt;= "I"</code>) catches it and it gets the A-I prefix.`;
  const bits = [
    `<b>${esc(F)}</b> is in the ${["A-I", "J-R", "S-Z"][bandOf(F)]} band, so the prefix is <b>${esc(prefixFor(name))}</b>.`,
  ];
  if (f !== F)
    bits.push(
      `The name starts with a lower-case <b>${esc(f)}</b>. Folding it to <b>${esc(F)}</b> first is what keeps lower case in the same bands: raw lower-case letters all sort after every capital, so they would all fall to S-Z.`,
    );
  if (F === "I" || F === "R" || F === "S" || F === "J")
    bits.push(
      `<b>${F}</b> is a band edge: one letter over and the prefix changes, which is why the tests are <code class='inl'>&lt;=</code> and not <code class='inl'>&lt;</code>.`,
    );
  return bits.join(" ");
}

// ── STEP — fold the case, then walk down the bands ───────────────────────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">generateSignature</span>(<span class="tok" data-t="arg">name, title, company</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> <span class="tok" data-t="first">first</span> = name.<span class="fn">charAt</span>(<span class="st">0</span>).<span class="tok" data-t="up"><span class="fn">toUpperCase</span>()</span>;`,
  },
  {
    ln: 3,
    html: `  <span class="k">let</span> <span class="tok" data-t="prefix">prefix</span> = <span class="tok" data-t="szdef"><span class="st">"::"</span></span>;`,
  },
  {
    ln: 4,
    html: `  <span class="k">if</span> (<span class="tok" data-t="t1">first &lt;= <span class="st">"I"</span></span>) prefix = <span class="tok" data-t="p1"><span class="st">"&gt;&gt;"</span></span>;`,
  },
  {
    ln: 5,
    html: `  <span class="k">else if</span> (<span class="tok" data-t="t2">first &lt;= <span class="st">"R"</span></span>) prefix = <span class="tok" data-t="p2"><span class="st">"--"</span></span>;`,
  },
  {
    ln: 6,
    html: `  <span class="k">return</span> <span class="tok" data-t="ret">prefix + name + <span class="st">", "</span> + title + <span class="st">" at "</span> + company</span>;`,
  },
  { ln: 7, html: `}` },
];

function trace(idx: number) {
  const cs = CASES[Math.max(1, Math.min(CASES.length, idx)) - 1];
  if (!cs) throw new Error("no case");
  const { name, title, company } = cs;
  const first = name.charAt(0).toUpperCase();
  const sig = generateSignature(name, title, company);
  const pre = prefixFor(name);
  const steps: DbgStep[] = [];
  const q = (x: string) => JSON.stringify(x);

  const S = (
    line: number,
    note: string,
    x: {
      focus?: string;
      changed?: string[];
      eval?: { expr: string; val: boolean };
      done?: boolean;
      prefix?: string; // the value of prefix at this step
    } = {},
  ) => {
    // A name appears in the panel only once the line that declares it has run.
    const vars: Record<string, unknown> = { name: q(name), title: q(title), company: q(company) };
    if (line >= 2) vars["first"] = q(first);
    if (line >= 3) vars["prefix"] = q(x.prefix ?? "::");
    const structs: { label: string; items: string[]; newest?: boolean }[] = [];
    if (line >= 6)
      structs.push({ label: "pieces", items: [pre, name, ", ", title, " at ", company].map(q) });
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? q(sig) : undefined,
      frames: [
        {
          title: `generateSignature(${q(name)}, ...)`,
          vars,
          changed: x.changed ?? [],
          structs,
          ret: x.done ? { value: q(sig) } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `Three strings come in. Only the <b>name</b> decides anything: its first letter picks one of three prefixes. The title and company are copied in as they are.`,
    { focus: "arg" },
  );
  S(
    2,
    name.charAt(0) === first
      ? `The first character of ${q(name)} is <b>${esc(first)}</b>. It is already a capital, and <code class='inl'>toUpperCase()</code> is still there so a lower-case name lands in the same band.`
      : `The first character of ${q(name)} is the lower-case <b>${esc(name.charAt(0))}</b>. Folded to <b>${esc(first)}</b> it is compared as a capital; raw, a lower-case letter sorts after every capital and would always look like S-Z.`,
    { focus: "up", changed: ["first"] },
  );
  S(
    3,
    `Start from the S-Z prefix <b>"::"</b>. It is the default because it is the band left over: if the name is neither A-I nor J-R, it is S-Z, and no third test is needed.`,
    { focus: "szdef", changed: ["prefix"] },
  );
  const inAI = first <= "I";
  S(
    4,
    inAI
      ? `<b>${esc(first)}</b> &lt;= "I", so the name is in A-I. The prefix becomes <b>"&gt;&gt;"</b> and the <code class='inl'>else</code> is never reached.`
      : `<b>${esc(first)}</b> is after "I", so this is not the A-I band. The prefix stays <b>"::"</b> for now and the next test runs.`,
    {
      focus: inAI ? "p1" : "t1",
      changed: inAI ? ["prefix"] : [],
      prefix: inAI ? ">>" : "::",
      eval: { expr: `first <= "I"`, val: inAI },
    },
  );
  if (!inAI) {
    const inJR = first <= "R";
    S(
      5,
      inJR
        ? `<b>${esc(first)}</b> &lt;= "R", so the name is in J-R (the A-I names were already taken). The prefix becomes <b>"--"</b>.`
        : `<b>${esc(first)}</b> is after "R" as well, so the name is in S-Z. The prefix stays the default <b>"::"</b>: no assignment was needed.`,
      {
        focus: inJR ? "p2" : "t2",
        changed: inJR ? ["prefix"] : [],
        prefix: inJR ? "--" : "::",
        eval: { expr: `first <= "R"`, val: inJR },
      },
    );
  }
  S(
    6,
    `Glue it together: the prefix <b>${esc(pre)}</b>, the name, a comma and space, the title, " at ", the company. The prompt's exact separators are the whole format: <b>${esc(sig)}</b>.`,
    { focus: "ret", prefix: pre, done: true },
  );
  return steps;
}

export default {
  n: 94,
  id: "email-signature-generator",
  title: "Email Signature Generator",
  dates: ["2025-11-12"],
  statement: `Given strings for a person's name, title, and company, return an email signature as a single string using the following rules: <ul><li>The name should appear first, preceded by a prefix that depends on the first letter of the name. For names starting with (case-insensitive): <code class="inl">A-I</code> use <code class="inl">&gt;&gt;</code>, <code class="inl">J-R</code> use <code class="inl">--</code>, <code class="inl">S-Z</code> use <code class="inl">::</code>.</li><li>A comma and space (<code class="inl">, </code>) should follow the name.</li><li>The title and company should follow, separated by <code class="inl">" at "</code> (with spaces around it).</li></ul> <span class="rule">Example: <code class="inl">generateSignature("Quinn Waverly", "Founder and CEO", "TechCo")</code> → <code class="inl">"--Quinn Waverly, Founder and CEO at TechCo"</code>.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(1)",
      approach: `Fold the first letter to upper case, pick the prefix with two comparisons, and concatenate. The alphabet strip shows the three bands and lights the letter your name starts with; the red line scores the shortcut that skips <code class='inl'>toUpperCase()</code>. That shortcut passes all five official cases (the lower-case <b>windstorm</b> is in S-Z either way), so the gap is ours to show: case <b>6</b>, <b>irene Vale</b>, would get <code class='inl'>::</code> instead of <code class='inl'>&gt;&gt;</code>. Cases 1 to 5 are freeCodeCamp's; 6 to 8 are ours: the lower-case trap, then <b>Ray</b> and <b>Sol</b>, the two letters either side of the J-R / S-Z border. Edit any of the three fields.`,
      code: `// The first letter (upper-cased) picks the prefix; the rest is concatenation.
function generateSignature(name: string, title: string, company: string): string {
  const first = name.charAt(0).toUpperCase();
  let prefix = "::";                      // S-Z is whatever the two tests below leave
  if (first <= "I") prefix = ">>";
  else if (first <= "R") prefix = "--";
  return prefix + name + ", " + title + " at " + company;
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `Walk the two comparisons. <b>Case 2</b> (Alice) stops at the first test; <b>case 1</b> (Quinn) fails it and takes the second; <b>case 5</b> (windstorm) fails both and keeps the default <b>"::"</b>. <b>Case 6</b> is ours: watch <code class='inl'>first</code> turn from <b>i</b> to <b>I</b> on line 2, the line that keeps lower case in the A-I band. Cases 7 and 8 sit on the J-R / S-Z border. The state panel appears piece by piece as each line runs. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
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
