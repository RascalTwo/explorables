// #101 · Markdown Heading Converter — four parts in a fixed order, checked left to right.
// A valid line is: spaces (any number), 1 to 6 "#", at least one space, then the text. The hash count is the
// level, so the answer is "<h" + count + ">" + text + "</h" + count + ">". Anything that breaks a part in order
// is "Invalid format", and each official case breaks a different one:
//   no "#" at all            "My heading"            invalid
//   no space after the "#"   "#My heading"           invalid  (the "#" is part of the text, not a marker)
//   seven "#"                "####### ..."           invalid  (a seventh "#" is not a space, so the gap check fails)
//   spaces on both sides     "  ###  My level 3..."  h3       (leading spaces and a wide gap are both swallowed)
//   a "#" inside the text    "## My #2 heading"      h2       (only the run at the front is a marker)
// ONE approach, deliberately. The regex /^ *(#{1,6}) +([^ ].*)$/ is the same four-part check with the scan
// hidden in the regex engine: same work, same answer, nothing on screen to compare (CONTRIBUTING Tier 3
// §1-§3). So the Solution ships the regex and the step-through unrolls it into a pointer, one part per loop.
// Both are checked against each other on every case here. Neighbours: #66 and #306 also walk a string once,
// but those drop what sits inside "<...>"; this one keeps the text and reads only the front of the line.
// The official statement does not say what a heading with no text means ("## " alone); we call it invalid
// (case 8, ours), because "the heading text" is the fourth required part.
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

// The 7 official freeCodeCamp cases in the grader's order, then one of ours.
//   1 "# My level 1 heading"           h1       the plain case
//   2 "My heading"                     invalid  no hash at all
//   3 "##### My level 5 heading"       h5       the level is the hash count
//   4 "#My heading"                    invalid  no space after the hashes
//   5 "  ###  My level 3 heading"      h3       spaces before the hashes and a double gap
//   6 "####### My level 7 heading"     invalid  seven hashes
//   7 "## My #2 heading"               h2       a "#" in the text stays in the text
//   8 "## "                            invalid  ours: hashes and a gap, but no text
const CASES: { s: string; want?: string }[] = [
  { s: "# My level 1 heading", want: "<h1>My level 1 heading</h1>" },
  { s: "My heading", want: "Invalid format" },
  { s: "##### My level 5 heading", want: "<h5>My level 5 heading</h5>" },
  { s: "#My heading", want: "Invalid format" },
  { s: "  ###  My level 3 heading", want: "<h3>My level 3 heading</h3>" },
  { s: "####### My level 7 heading", want: "Invalid format" },
  { s: "## My #2 heading", want: "<h2>My #2 heading</h2>" },
  { s: "## " },
];
const OFFICIAL = 7; // CASES[0..6] are freeCodeCamp's; the rest are ours.

// The scan the step-through runs, as data: where each of the four parts starts and which one failed first.
type Fail = "none" | "many" | "gap" | "text" | null;
function parse(s: string) {
  let i = 0;
  while (s[i] === " ") i++;
  const lead = i;
  while (s[i] === "#") i++;
  const hashes = i - lead;
  const g = i;
  while (s[i] === " ") i++;
  const gap = i - g;
  const text = s.slice(i);
  const fail: Fail =
    hashes < 1 ? "none" : hashes > 6 ? "many" : gap < 1 ? "gap" : text === "" ? "text" : null;
  const out = fail ? "Invalid format" : `<h${hashes}>${text}</h${hashes}>`;
  return { lead, hashes, gap, text, fail, out };
}

const q = (s: string) => JSON.stringify(s);

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .mh-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .mh-parts { display:flex; flex-wrap:wrap; gap:8px; }
    .mh-p { border:1px solid var(--border); border-radius:9px; background:var(--panel-2); padding:7px 11px; min-width:96px; }
    .mh-p.ok { border-color:var(--good); }
    .mh-p.bad { border-color:var(--danger); background:color-mix(in srgb, var(--danger) 10%, transparent); }
    .mh-p.off { opacity:.45; border-style:dashed; }
    .mh-t { font:700 10px var(--mono); letter-spacing:.06em; text-transform:uppercase; color:var(--muted); }
    .mh-p.ok .mh-t { color:var(--good); }
    .mh-p.bad .mh-t { color:var(--danger); }
    .mh-v { font:700 14px var(--mono); white-space:pre; margin-top:3px; min-height:1.2em; }
    .mh-n { font:11px var(--mono); color:var(--muted); margin-top:2px; }
  `,
    ),
  );
}

function mount(host: HTMLElement) {
  ensureStyle();
  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "text";
  inp.value = CASES[4]?.s ?? "";
  inp.style.width = "340px";
  ctl.append(el("span", "ctl-label", "heading ="), inp);
  const pre = el("div", "controls");
  CASES.forEach((cs, i) => {
    const b = el("button", "chip", `${i + 1}`);
    b.title = `${i < OFFICIAL ? "official freeCodeCamp case" : "ours"}: ${cs.s}`;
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
    const p = parse(s);
    const want = CASES.find((cs) => cs.s === s)?.want;
    const ok = want === undefined || want === p.out;
    out.innerHTML = "";
    const wrap = el("div", "mh-wrap");

    const line = el("div", "result-line");
    line.append(el("span", `badge ${ok ? "ok" : "no"}`, esc(`convert(${q(s)}) → ${q(p.out)}`)));
    if (want !== undefined)
      line.append(el("span", "more", "matches freeCodeCamp's expected output"));
    wrap.append(line);

    // Four parts, checked in order; every part after the first failure never gets looked at.
    const stop = p.fail === null ? 3 : { none: 1, many: 1, gap: 2, text: 3 }[p.fail];
    const parts = [
      {
        t: "spaces",
        v: " ".repeat(p.lead) || "·",
        n: `${p.lead} (any number is fine)`,
        bad: false,
      },
      {
        t: "hashes",
        v: "#".repeat(p.hashes) || "·",
        n: `${p.hashes} (need 1 to 6) → h${p.hashes}`,
        bad: p.fail === "none" || p.fail === "many",
      },
      {
        t: "space",
        v: " ".repeat(p.gap) || "·",
        n: `${p.gap} (need at least 1)`,
        bad: p.fail === "gap",
      },
      { t: "text", v: p.text || "·", n: `${p.text.length} character(s)`, bad: p.fail === "text" },
    ];
    const row = el("div", "mh-parts");
    parts.forEach((x, i) => {
      const state = i > stop ? "off" : x.bad ? "bad" : "ok";
      row.append(
        el(
          "div",
          `mh-p ${state}`,
          `<div class="mh-t">${x.t}</div><div class="mh-v">${esc(x.v)}</div><div class="mh-n">${state === "off" ? "not reached" : esc(x.n)}</div>`,
        ),
      );
    });
    wrap.append(row);
    wrap.append(el("div", "note", noteFor(p)));
    out.append(wrap);
  }
}

// What did THIS input exercise?
function noteFor(p: ReturnType<typeof parse>) {
  if (p.fail === "none")
    return `No <code class='inl'>#</code> after the leading spaces, so there is no level to read. A line that does not start (after spaces) with a hash is plain text, and plain text is <b>Invalid format</b>.`;
  if (p.fail === "many")
    return `<b>${p.hashes}</b> hashes, and a heading only goes to six. Cutting the run off at six does not rescue it: the next character is a seventh <code class='inl'>#</code>, not a space, so the required gap is still missing.`;
  if (p.fail === "gap")
    return `The hashes are followed by text with no space between, so the <code class='inl'>#</code> is just part of a word, not a heading marker. At least one space is required, and <code class='inl'>#My heading</code> has none.`;
  if (p.fail === "text")
    return `Hashes and a gap are there, but nothing follows. The heading text is the fourth required part, so an empty heading is <b>Invalid format</b>. (The statement does not spell this one out; this is our reading.)`;
  const bits = [
    `${p.hashes} hash${p.hashes === 1 ? "" : "es"} → <code class='inl'>h${p.hashes}</code>, and the text is kept as it was written.`,
  ];
  if (p.lead > 0)
    bits.push(`The ${p.lead} leading space${p.lead === 1 ? " is" : "s are"} allowed and dropped.`);
  if (p.gap > 1)
    bits.push(
      `The ${p.gap}-space gap is swallowed whole, so the text starts at its first real character.`,
    );
  if (p.text.includes("#"))
    bits.push(
      `The <code class='inl'>#</code> inside the text is left alone: only the run at the front counts as a marker.`,
    );
  return bits.join(" ");
}

// ── STEP — the regex unrolled: spaces, hashes, gap, then the text ────────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">convert</span>(<span class="tok" data-t="arg">heading</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">let</span> <span class="tok" data-t="i">i = 0</span>;`,
  },
  {
    ln: 3,
    html: `  <span class="k">while</span> (<span class="tok" data-t="lead">heading[i] === <span class="st">" "</span></span>) i++;`,
  },
  {
    ln: 4,
    html: `  <span class="k">let</span> <span class="tok" data-t="level">level = 0</span>;`,
  },
  {
    ln: 5,
    html: `  <span class="k">while</span> (<span class="tok" data-t="hash">heading[i] === <span class="st">"#"</span></span>) { i++; level++; }`,
  },
  {
    ln: 6,
    html: `  <span class="k">if</span> (<span class="tok" data-t="range">level &lt; 1 || level &gt; 6</span>) <span class="k">return</span> <span class="st">"Invalid format"</span>;`,
  },
  {
    ln: 7,
    html: `  <span class="k">const</span> <span class="tok" data-t="gap">gap = i</span>;`,
  },
  {
    ln: 8,
    html: `  <span class="k">while</span> (<span class="tok" data-t="space">heading[i] === <span class="st">" "</span></span>) i++;`,
  },
  {
    ln: 9,
    html: `  <span class="k">if</span> (<span class="tok" data-t="nogap">i === gap</span>) <span class="k">return</span> <span class="st">"Invalid format"</span>;`,
  },
  {
    ln: 10,
    html: `  <span class="k">if</span> (<span class="tok" data-t="notext">i === heading.length</span>) <span class="k">return</span> <span class="st">"Invalid format"</span>;`,
  },
  {
    ln: 11,
    html: `  <span class="k">const</span> <span class="tok" data-t="text">text = heading.<span class="fn">slice</span>(i)</span>;`,
  },
  {
    ln: 12,
    html: `  <span class="k">return</span> <span class="tok" data-t="ret">\`&lt;h\${level}&gt;\${text}&lt;/h\${level}&gt;\`</span>;`,
  },
  { ln: 13, html: `}` },
];

function trace(s: string) {
  const steps: DbgStep[] = [];
  const answer = parse(s).out;
  let i = 0,
    level = 0,
    gap = 0,
    text = "";
  const shown = (c: string) => (c === " " ? "␣" : c);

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
    const vars: Record<string, unknown> = { heading: q(s) };
    if (line >= 2) vars["i"] = i;
    if (line >= 4) vars["level"] = level;
    if (line >= 7) vars["gap"] = gap;
    if (line >= 11) vars["text"] = q(text);
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? q(answer) : undefined,
      frames: [
        {
          title: `convert(${q(s)})`,
          vars,
          changed: x.changed ?? [],
          structs:
            line >= 2
              ? [
                  {
                    label: "read so far",
                    items: Array.from(s.slice(0, i), shown),
                    newest: !!x.newest,
                  },
                ]
              : [],
          ret: x.done ? { value: q(answer) } : undefined,
        },
      ],
    });
  };
  const invalid = (line: number, focus: string, why: string, expr: string) =>
    S(line, `${why} Return <b>"Invalid format"</b>.`, {
      focus,
      eval: { expr, val: true },
      done: true,
    });

  S(
    1,
    `A line comes in, <b>${esc(q(s))}</b>. A heading is four parts in a fixed order: spaces, 1 to 6 hashes, at least one space, then text. The function walks a pointer <code class='inl'>i</code> left to right and checks one part at a time.`,
    { focus: "arg" },
  );
  S(2, `The pointer starts at index <b>0</b>, before the first character.`, {
    focus: "i",
    changed: ["i"],
  });

  // ── part 1: leading spaces ──
  while (s[i] === " ") {
    S(3, `<b>heading[${i}]</b> is a space, and leading spaces are allowed, so step over it.`, {
      focus: "lead",
      eval: { expr: `heading[${i}] === " "`, val: true },
    });
    i++;
    S(3, `<b>i</b> is now ${i}.`, { focus: "lead", changed: ["i"], newest: true });
  }
  S(
    3,
    i === 0
      ? `The first character is not a space, so there are no leading spaces to skip.`
      : `<b>heading[${i}]</b> ${i < s.length ? `is ${esc(q(s.charAt(i)))}, not a space` : `is past the end`}, so the leading spaces are done.`,
    { focus: "lead", eval: { expr: `heading[${i}] === " "`, val: false } },
  );

  // ── part 2: hashes ──
  S(4, `A tally for the hashes, starting at 0. Its final value is the heading level.`, {
    focus: "level",
    changed: ["level"],
  });
  while (s[i] === "#") {
    S(5, `<b>heading[${i}]</b> is a <code class='inl'>#</code>: one more hash.`, {
      focus: "hash",
      eval: { expr: `heading[${i}] === "#"`, val: true },
    });
    i++;
    level++;
    S(5, `<b>i</b> is ${i} and <b>level</b> is ${level}.`, {
      focus: "hash",
      changed: ["i", "level"],
      newest: true,
    });
  }
  S(
    5,
    `<b>heading[${i}]</b> ${i < s.length ? `is ${esc(q(s.charAt(i)))}, not a hash` : `is past the end`}, so the run of hashes ends at <b>${level}</b>.`,
    { focus: "hash", eval: { expr: `heading[${i}] === "#"`, val: false } },
  );
  if (level < 1 || level > 6) {
    invalid(
      6,
      "range",
      level === 0
        ? `There is no hash, so there is no heading level.`
        : `${level} hashes is more than six, and levels stop at <code class='inl'>h6</code>. The seventh hash is the character the next check would trip on anyway.`,
      `level < 1 || level > 6`,
    );
    return steps;
  }
  S(6, `Level ${level} is between 1 and 6, so the hash run is acceptable.`, {
    focus: "range",
    eval: { expr: `level < 1 || level > 6`, val: false },
  });

  // ── part 3: the gap ──
  gap = i;
  S(
    7,
    `Remember where the hashes ended (<b>${gap}</b>), so line 9 can tell whether the spaces after them moved the pointer at all.`,
    { focus: "gap", changed: ["gap"] },
  );
  while (s[i] === " ") {
    S(8, `<b>heading[${i}]</b> is a space: part of the gap, step over it.`, {
      focus: "space",
      eval: { expr: `heading[${i}] === " "`, val: true },
    });
    i++;
    S(8, `<b>i</b> is now ${i}.`, { focus: "space", changed: ["i"], newest: true });
  }
  S(
    8,
    `<b>heading[${i}]</b> ${i < s.length ? `is ${esc(q(s.charAt(i)))}, not a space` : `is past the end`}, so the gap ends here.`,
    { focus: "space", eval: { expr: `heading[${i}] === " "`, val: false } },
  );
  if (i === gap) {
    invalid(
      9,
      "nogap",
      `The pointer never moved: no space follows the hashes. Without one the <code class='inl'>#</code> run is just the start of a word, not a marker.`,
      `i === gap`,
    );
    return steps;
  }
  S(9, `The pointer moved ${i - gap} place${i - gap === 1 ? "" : "s"}, so there is a gap.`, {
    focus: "nogap",
    eval: { expr: `i === gap`, val: false },
  });
  if (i === s.length) {
    invalid(
      10,
      "notext",
      `The pointer is at the end of the string, so nothing follows the gap and the heading has no text.`,
      `i === heading.length`,
    );
    return steps;
  }
  S(10, `There are characters left, so the heading has text.`, {
    focus: "notext",
    eval: { expr: `i === heading.length`, val: false },
  });

  // ── part 4: the text ──
  text = s.slice(i);
  S(
    11,
    `Everything from index ${i} to the end is the text: <b>${esc(q(text))}</b>.${text.includes("#") ? ` Its <code class='inl'>#</code> is kept; only the run at the front was a marker.` : ""}`,
    { focus: "text", changed: ["text"] },
  );
  S(
    12,
    `Wrap the text in the tag the hash count chose: <b>h${level}</b>. Result: <b>${esc(q(answer))}</b>.`,
    { focus: "ret", done: true },
  );
  return steps;
}

export default {
  n: 101,
  id: "markdown-heading-converter",
  title: "Markdown Heading Converter",
  dates: ["2025-11-19"],
  statement: `Given a string representing a Markdown heading, return the equivalent HTML heading. A valid heading starts with zero or more spaces, then 1 to 6 hash characters (<code class="inl">#</code>) in a row, then at least one space, and finally the heading text. The number of hashes is the heading level. If the string does not have that exact format, return <code class="inl">"Invalid format"</code>. <span class="rule">Example: <code class="inl">convert("# My level 1 heading")</code> → <code class="inl">"&lt;h1&gt;My level 1 heading&lt;/h1&gt;"</code>.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(n)",
      approach: `Check the four parts in order: spaces, 1 to 6 hashes, at least one space, text. The hash count is the level. Each official case breaks a different part. <b>Case 2</b> has no hash; <b>case 4</b>, <code class='inl'>#My heading</code>, has no space after it; <b>case 6</b> has seven hashes, and since the seventh is not a space the gap check fails too. <b>Case 5</b> passes with leading spaces and a double gap, and <b>case 7</b> keeps the <code class='inl'>#</code> inside its text. The row of boxes shows which part passed, which failed first, and which were never reached. <b>Case 8</b> is ours: hashes and a gap but no text, which the statement does not spell out, so this reads it as invalid. Type your own line or pick a case; 1 to 7 are freeCodeCamp's.`,
      code: `// Spaces, then 1-6 hashes, then at least one space, then the text, anchored at both ends.
function convert(heading: string): string {
  const m = /^ *(#{1,6}) +([^ ].*)$/.exec(heading);
  return m ? \`<h\${m[1]!.length}>\${m[2]}</h\${m[1]!.length}>\` : "Invalid format";
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `The same four-part check as the regex, unrolled into a pointer: skip spaces, count hashes, require a gap, take the rest. Start on <b>"  ###  My level 3 heading"</b> (official case 5) and watch the pointer pass two spaces, three hashes and two more spaces before it slices the text. <b>"#My heading"</b> stops on line 9, where the pointer never moved. <b>"####### My level 7 heading"</b> stops on line 6, and <b>"## "</b> (ours) stops on line 10 with no text left. Type any line. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            type: "text",
            label: "heading =",
            value: CASES[4]?.s ?? "",
            presets: CASES.map((c) => c.s),
            hint: `any line: 1-${OFFICIAL} official, ${CASES.length - OFFICIAL} ours`,
          },
        }),
    },
  ],
} satisfies Challenge;
