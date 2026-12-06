// #83 · Signature Validation — capitals are 27-52, not 1-26; non-letters add 0.
// The value table is the whole problem, and it has three ranges, not two:
//   a-z -> 1..26   (charCode - 96)
//   A-Z -> 27..52  (charCode - 38)    capitals come AFTER the lowercase block, they do not repeat it
//   anything else -> 0   (spaces, digits, punctuation, accents)
// Two things worth knowing:
//   - message and key are scored by the same rule, so the signature of both is just the score of message + key.
//   - the compare is a plain `===` on a number, so a text with no letters at all has signature 0, and 0 is a valid match.
// The natural wrong turn is lowercasing first (A = 1). "freeCodeCamp" + "Rocks" is 238 only because the capitals count
// 27 more each; the demo's red line shows what the case-blind total would have been.
// ONE approach, deliberately. A lookup table, a reduce, or a regex replace are the same left-to-right sum spelled
// differently; there is no wasteful act to name that would not also be a different spelling (CONTRIBUTING Tier 3 §1-§3).
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";
import { must } from "@viz/kit";

// The 6 official freeCodeCamp cases in the grader's order, then two of ours.
//   1 foo/bar 57                       the statement's example: 36 + 21
//   2 foo/bar 54                       same text, wrong signature: false
//   3 freeCodeCamp/Rocks 238           capitals count 27+ (C, C, R)
//   4 Is this valid?/No 210            punctuation and spaces are worth 0; wrong signature
//   5 Is this valid?/Yes 233           same message, other key: true
//   6 Check out ... podcast,/in the mobile app 514   long, mixed, trailing comma
//   7 azAZ / "" 106                    ours: all four range edges (1, 26, 27, 52) catch an off-by-one in 96 or 38
//   8 "123 !? é" / "---" 0             ours: nothing has a value (even the accented é), so the sum is 0 and 0 matches
const CASES: { message: string; key: string; signature: number }[] = [
  { message: "foo", key: "bar", signature: 57 },
  { message: "foo", key: "bar", signature: 54 },
  { message: "freeCodeCamp", key: "Rocks", signature: 238 },
  { message: "Is this valid?", key: "No", signature: 210 },
  { message: "Is this valid?", key: "Yes", signature: 233 },
  { message: "Check out the freeCodeCamp podcast,", key: "in the mobile app", signature: 514 },
  { message: "azAZ", key: "", signature: 106 },
  { message: "123 !? é", key: "---", signature: 0 },
];
const OFFICIAL = 6; // CASES[0..5] are freeCodeCamp's; the rest are ours.

const value = (ch: string) => {
  const c = must(ch.codePointAt(0));
  if (c >= 97 && c <= 122) return c - 96;
  if (c >= 65 && c <= 90) return c - 38;
  return 0;
};
const score = (s: string) => Array.from(s).reduce((t, ch) => t + value(ch), 0);
// The tempting shortcut: lowercase first, so A = 1 and the capitals stop counting extra.
const caseBlind = (message: string, key: string) =>
  score(message.toLowerCase()) + score(key.toLowerCase());
const show = (ch: string) => (ch === " " ? "␣" : ch);

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .sv-wrap { display:flex; flex-direction:column; gap:10px; margin-top:10px; }
    .sv-lbl { font:12px var(--mono); color:var(--muted); margin-bottom:3px; }
    .sv-lbl b { color:var(--text); }
    .sv-row { display:flex; flex-wrap:wrap; gap:3px; }
    .sv-c { display:flex; flex-direction:column; align-items:center; min-width:26px; padding:3px 4px; border-radius:6px; border:1px solid var(--border); background:var(--panel-2); font:13px var(--mono); }
    .sv-c i { font:600 11px var(--mono); font-style:normal; color:var(--muted); }
    .sv-c.lo { border-color:var(--accent); } .sv-c.lo i { color:var(--accent); }
    .sv-c.up { border-color:var(--warn); } .sv-c.up i { color:var(--warn); }
    .sv-c.zero { opacity:.55; }
    .sv-r { font:12px var(--mono); padding:5px 10px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); align-self:flex-start; }
    .sv-r b { color:var(--text); }
    .sv-r.hot { border-color:var(--danger); color:var(--danger); }
    .sv-r.hot b { color:var(--danger); }
  `,
    ),
  );
}

function mount(host: HTMLElement) {
  ensureStyle();
  const ctl = el("div", "controls");
  const msg = el("input");
  msg.type = "text";
  msg.value = must(CASES[2]).message;
  msg.style.width = "300px";
  const key = el("input");
  key.type = "text";
  key.value = must(CASES[2]).key;
  key.style.width = "160px";
  const sig = el("input");
  sig.type = "number";
  sig.value = String(must(CASES[2]).signature);
  sig.style.width = "80px";
  ctl.append(
    el("span", "ctl-label", "message"),
    msg,
    el("span", "ctl-label", "key"),
    key,
    el("span", "ctl-label", "signature"),
    sig,
  );
  const pre = el("div", "controls");
  CASES.forEach((cs, i) => {
    const b = el("button", "chip", `${i + 1}`);
    b.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    b.addEventListener("click", () => {
      msg.value = cs.message;
      key.value = cs.key;
      sig.value = String(cs.signature);
      render();
    });
    pre.append(b);
  });
  const out = el("div");
  host.append(ctl, pre, out);
  for (const i of [msg, key, sig]) i.addEventListener("input", render);
  render();

  function row(label: string, text: string) {
    const box = el("div");
    box.append(el("div", "sv-lbl", `${label} <b>= ${score(text)}</b>`));
    const r = el("div", "sv-row");
    for (const ch of text) {
      const v = value(ch);
      const cls = v === 0 ? "zero" : v <= 26 ? "lo" : "up";
      r.append(el("span", `sv-c ${cls}`, `${esc(show(ch))}<i>${v}</i>`));
    }
    if (text === "") r.append(el("span", "muted", "empty: contributes 0"));
    box.append(r);
    return box;
  }

  function render() {
    const m = msg.value;
    const k = key.value;
    const given = Number(sig.value);
    const sm = score(m);
    const sk = score(k);
    const total = sm + sk;
    const ok = total === given;
    out.innerHTML = "";
    const wrap = el("div", "sv-wrap");
    const line = el("div", "result-line");
    line.append(
      el("span", `badge ${ok ? "ok" : "no"}`, `verify(…, ${given}) → ${ok}`),
      el(
        "span",
        "more",
        ok
          ? `computed ${total} = ${sm} + ${sk}`
          : `computed ${total} = ${sm} + ${sk}, ${Math.abs(total - given)} ${total > given ? "above" : "below"} the signature`,
      ),
    );
    wrap.append(line, row("message", m), row("key", k));
    const blind = caseBlind(m, k);
    const hot = blind !== total;
    wrap.append(
      el(
        "div",
        `sv-r${hot ? " hot" : ""}`,
        `lowercase first (A = 1): <b>${blind}</b>${hot ? ` ✗ off by ${total - blind}` : " (no capitals here, so it happens to agree)"}`,
      ),
    );
    wrap.append(el("div", "note", noteFor(m, k, total)));
    out.append(wrap);
  }
}

// What did THIS input exercise?
function noteFor(m: string, k: string, total: number) {
  const chars = [...Array.from(m), ...Array.from(k)];
  const caps = chars.filter((c) => value(c) > 26).length;
  const dead = chars.filter((c) => value(c) === 0).length;
  const bits = [
    `Message and key are scored by one rule, so ${total} is simply the total of all ${chars.length} characters taken together.`,
  ];
  if (caps)
    bits.push(
      `${caps} capital${caps === 1 ? "" : "s"} (amber) sit in the 27-52 block, which is why a capital is worth 26 more than the same letter in lowercase.`,
    );
  if (dead)
    bits.push(
      `${dead} character${dead === 1 ? " is" : "s are"} not a letter a-z or A-Z and add nothing, even though they are still looped over.`,
    );
  if (chars.length === 0)
    bits.push("Nothing to score: the total is 0, and a signature of 0 would match.");
  return bits.join(" ");
}

// ── STEP — one character at a time over message + key ────────────────────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">verify</span>(<span class="tok" data-t="arg">message, key, signature</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">let</span> <span class="tok" data-t="init">sum = <span class="nu">0</span></span>;`,
  },
  {
    ln: 3,
    html: `  <span class="k">for</span> (<span class="k">const</span> <span class="tok" data-t="ch">ch</span> <span class="k">of</span> message + key) {`,
  },
  {
    ln: 4,
    html: `    sum += <span class="tok" data-t="lo">ch &gt;= <span class="st">"a"</span> &amp;&amp; ch &lt;= <span class="st">"z"</span> ? ch.<span class="fn">charCodeAt</span>(<span class="nu">0</span>) - <span class="nu">96</span></span>`,
  },
  {
    ln: 5,
    html: `         : <span class="tok" data-t="up">ch &gt;= <span class="st">"A"</span> &amp;&amp; ch &lt;= <span class="st">"Z"</span> ? ch.<span class="fn">charCodeAt</span>(<span class="nu">0</span>) - <span class="nu">38</span></span> : <span class="tok" data-t="zero"><span class="nu">0</span></span>;`,
  },
  { ln: 6, html: `  }` },
  {
    ln: 7,
    html: `  <span class="k">return</span> <span class="tok" data-t="ret">sum === signature</span>;`,
  },
  { ln: 8, html: `}` },
];

function trace(idx: number) {
  const cs = must(CASES[Math.max(1, Math.min(CASES.length, Math.floor(idx) || 1)) - 1]);
  const { message, key, signature } = cs;
  const chars = [...Array.from(message), ...Array.from(key)];
  const steps: DbgStep[] = [];
  let sum = 0;
  let cur = -1;
  const counted: string[] = [];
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
    const vars: Record<string, unknown> = {
      message: JSON.stringify(message),
      key: JSON.stringify(key),
      signature,
    };
    if (line >= 2) vars["sum"] = sum;
    if (line >= 3 && line <= 6 && cur >= 0) vars["ch"] = JSON.stringify(chars[cur]);
    const structs: { label: string; items: string[]; newest?: boolean }[] = [];
    if (line >= 2)
      structs.push({
        label: "counted so far",
        items: [...counted],
        newest: line === 4 || line === 5,
      });
    const verdict = sum === signature;
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? String(verdict) : undefined,
      frames: [
        {
          title: `verify(${JSON.stringify(message)}, ${JSON.stringify(key)}, ${signature})`,
          vars,
          changed: x.changed ?? [],
          structs,
          ret: x.done ? { value: String(verdict) } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `Two strings and a claimed total. There is no need to treat them separately: the signature is the score of the message plus the score of the key, and a score is a sum over characters, so scoring <code class='inl'>message + key</code> as one string gives the same number.`,
    { focus: "arg" },
  );
  S(
    2,
    `<code class='inl'>sum</code> starts at <b>0</b>. If no character earns a value it stays 0, and that is a legitimate signature.`,
    {
      focus: "init",
      changed: ["sum"],
    },
  );
  chars.forEach((ch, i) => {
    cur = i;
    const c = must(ch.codePointAt(0));
    const v = value(ch);
    const fromKey = i >= Array.from(message).length;
    const first = i === Array.from(message).length && key !== "";
    S(
      3,
      `${first ? "The message is used up; the key starts here. " : ""}Next character: <b>${esc(JSON.stringify(ch))}</b> (${fromKey ? "key" : "message"}, code ${c}). Each one is classified by its character code, so no lookup table is needed.`,
      { focus: "ch", changed: ["ch"] },
    );
    sum += v;
    counted.push(`${show(ch)}:${v}`);
    if (c >= 97 && c <= 122)
      S(
        4,
        `${esc(ch)} is lowercase: ${c} - 96 = <b>${v}</b>, so a is 1 and z is 26. The running sum is now ${sum}.`,
        { focus: "lo", changed: ["sum"], eval: { expr: `"${ch}" is a-z`, val: true } },
      );
    else if (c >= 65 && c <= 90)
      S(
        5,
        `${esc(ch)} is a capital: ${c} - 38 = <b>${v}</b>. Capitals start at 27, not 1, so ${esc(ch)} is worth ${v - 26} more than its own lowercase would be, and the sum is now ${sum}.`,
        { focus: "up", changed: ["sum"], eval: { expr: `"${ch}" is A-Z`, val: true } },
      );
    else
      S(
        5,
        `${esc(JSON.stringify(ch))} is neither a-z nor A-Z, so the ternary falls through to <b>0</b>. The sum stays at ${sum}.`,
        { focus: "zero", changed: ["sum"], eval: { expr: `"${ch}" is a letter`, val: false } },
      );
  });
  S(
    7,
    `Every character has been read. The signature computed from the text is <b>${sum}</b> and the one given is <b>${signature}</b>, so <code class='inl'>===</code> says <b>${sum === signature}</b>${
      sum === signature ? "." : `: they differ by ${Math.abs(sum - signature)}.`
    }`,
    { focus: "ret", done: true, eval: { expr: `${sum} === ${signature}`, val: sum === signature } },
  );
  return steps;
}

export default {
  n: 83,
  id: "signature-validation",
  title: "Signature Validation",
  dates: ["2025-11-01"],
  statement: `Given a message string, a secret key string, and a signature number, decide whether the signature is valid. Letters have values: <code class="inl">a</code> to <code class="inl">z</code> are <code class="inl">1</code> to <code class="inl">26</code>, and <code class="inl">A</code> to <code class="inl">Z</code> are <code class="inl">27</code> to <code class="inl">52</code>. Every other character has no value. The signature is the sum of the message plus the sum of the key; return whether it equals the one given. <span class="rule">Example: <code class="inl">verify("foo", "bar", 57)</code> → <code class="inl">true</code>, since f + o + o = 6 + 15 + 15 = 36, b + a + r = 2 + 1 + 18 = 21, and 36 + 21 = 57.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(n)",
      approach: `Classify each character by its code: <b>a-z</b> is <code class='inl'>code - 96</code>, <b>A-Z</b> is <code class='inl'>code - 38</code>, anything else is 0. Sum over the message and the key with the same rule and compare. The capitals are a separate block that starts at 27, so lowercasing the text first is the tempting shortcut and it is wrong: the red line shows the case-blind total, and on case 3 it lands on 160 instead of 238 (three capitals, 26 short each). Type any message, key and signature, or use the chips: 1 to 6 are freeCodeCamp's, 7 (all four range edges) and 8 (no letters at all, signature 0) are ours.`,
      code: `// a-z = 1..26, A-Z = 27..52, everything else = 0. Score message + key, compare.
function verify(message: string, key: string, signature: number): boolean {
  let sum = 0;
  for (const ch of message + key) {
    sum += ch >= "a" && ch <= "z" ? ch.charCodeAt(0) - 96
         : ch >= "A" && ch <= "Z" ? ch.charCodeAt(0) - 38
         : 0;
  }
  return sum === signature;
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `Two steps per character: pick it up (line 3), then add its value (line 4 for a lowercase letter, line 5 for a capital or a non-letter). Start on <b>case 3</b> to watch the three capitals jump by 27 or more, or <b>case 4</b> to see spaces and "?" add nothing. Case <b>8</b> never leaves 0. Cases 1 to 6 are freeCodeCamp's; 7 and 8 are ours. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            label: "case =",
            value: 3,
            min: 1,
            max: CASES.length,
            presets: CASES.map((_, i) => i + 1),
            hint: `1-${CASES.length}: 1-${OFFICIAL} official, ${CASES.length - OFFICIAL} ours`,
          },
        }),
    },
  ],
} satisfies Challenge;
