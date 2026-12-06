// #92 · Extension Extractor — the extension is what follows the LAST dot, unless nothing does.
// Find the last "." and slice after it. Two cases return "none": there is no dot at all, or the dot is the final
// character so nothing follows it. A dot at index 0 is NOT one of them: ".gitignore" has the extension "gitignore",
// so the leading-dot file is not special-cased (the official case 4 pins that down). Case is returned as written.
// Two tempting shortcuts each pass most of the official six and fail the rest:
//   indexOf(".")          finds the FIRST dot, so "archive.tar.gz" gives "tar.gz" and "final.draft." gives "draft."
//                         (fails cases 5 and 6)
//   split(".").pop()      returns the whole name when there is no dot ("README") and "" after a trailing dot
//                         ("final.draft.") (fails cases 2 and 6)
// Both are shown as red lines under the demo rather than as variants: they are bugs, not strategies.
// ONE approach, deliberately. A regex /\.([^.]+)$/ is the same "last dot, something after it" rule written as a
// pattern: same answer, same O(n), nothing on screen to watch differ (CONTRIBUTING Tier 3 §1-§3).
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";

// The 6 official freeCodeCamp cases in the grader's order, then one of ours.
//   1 document.txt    one dot, something after it
//   2 README          no dot at all
//   3 image.PNG       the extension keeps its capitals
//   4 .gitignore      the only dot is the first character, and it still counts
//   5 archive.tar.gz  two dots: the last one wins
//   6 final.draft.    ends with a dot, so there is no extension
//   7 .               ours: the dot is both first AND last; "ends with a dot" beats "leading dot is fine"
const CASES: { s: string; want?: string }[] = [
  { s: "document.txt", want: "txt" },
  { s: "README", want: "none" },
  { s: "image.PNG", want: "PNG" },
  { s: ".gitignore", want: "gitignore" },
  { s: "archive.tar.gz", want: "gz" },
  { s: "final.draft.", want: "none" },
  { s: "." },
];
const OFFICIAL = 6; // CASES[0..5] are freeCodeCamp's; the rest are ours.

const getExtension = (f: string) => {
  const dot = f.lastIndexOf(".");
  if (dot === -1) return "none";
  if (dot === f.length - 1) return "none";
  return f.slice(dot + 1);
};
// The two tempting shortcuts, built only so the demo can score them on the same input.
const firstDot = (f: string) => {
  const dot = f.indexOf(".");
  return dot === -1 || dot === f.length - 1 ? "none" : f.slice(dot + 1);
};
const splitPop = (f: string) => f.split(".").pop() ?? "";
const q = JSON.stringify;

let styled = false;
function ensureStyle() {
  if (styled) return;
  styled = true;
  document.head.append(
    el(
      "style",
      null,
      `
    .ext-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .ext-row { display:flex; flex-wrap:wrap; gap:4px; }
    .ext-ch { font:700 15px var(--mono); min-width:26px; height:32px; padding:0 4px; display:flex; align-items:center; justify-content:center; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); position:relative; }
    .ext-ch.dot { border-color:var(--accent); color:var(--accent); }
    .ext-ch.last { background:var(--accent); color:var(--bg); }
    .ext-ch.ext { border-color:var(--good); color:var(--good); }
    .ext-ch i { position:absolute; top:-7px; font:700 9px var(--mono); font-style:normal; color:var(--bg); background:var(--accent); border-radius:8px; padding:0 4px; white-space:nowrap; }
    .ext-r { font:12px var(--mono); padding:5px 10px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); align-self:flex-start; }
    .ext-r.hot { border-color:var(--danger); color:var(--danger); }
    .ext-r b { color:var(--text); }
    .ext-r.hot b { color:var(--danger); }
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
  inp.style.width = "300px";
  ctl.append(el("span", "ctl-label", "filename ="), inp);
  const pre = el("div", "controls");
  CASES.forEach((cs, i) => {
    const b = el("button", "chip", esc(cs.s));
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
    const f = inp.value;
    const ext = getExtension(f);
    out.innerHTML = "";
    const idx = CASES.findIndex((cs) => cs.s === f);
    const want = idx >= 0 && idx < OFFICIAL ? CASES[idx]?.want : undefined;
    const wrap = el("div", "ext-wrap");

    const line = el("div", "result-line");
    line.append(
      el(
        "span",
        `badge ${want === undefined || want === ext ? "ok" : "no"}`,
        `getExtension(${esc(q(f))}) → ${esc(q(ext))}`,
      ),
    );
    if (want !== undefined)
      line.append(el("span", "more", "matches freeCodeCamp's expected output"));
    wrap.append(line);

    // One box per character: dots outlined, the last dot solid, the extension green.
    const dot = f.lastIndexOf(".");
    const keep = ext !== "none";
    const row = el("div", "ext-row");
    Array.from(f).forEach((ch, i) => {
      const cls = i === dot ? "dot last" : ch === "." ? "dot" : keep && i > dot ? "ext" : "";
      row.append(el("span", `ext-ch ${cls}`, `${esc(ch)}${i === dot ? "<i>last .</i>" : ""}`));
    });
    if (f === "") row.append(el("span", "muted", "(empty filename)"));
    wrap.append(row);

    for (const [name, fn] of [
      ["first dot (indexOf)", firstDot],
      ['split(".").pop()', splitPop],
    ] as const) {
      const bad = fn(f);
      const hot = bad !== ext;
      wrap.append(
        el(
          "div",
          `ext-r${hot ? " hot" : ""}`,
          `${esc(name)} <b>${esc(q(bad))}</b>${hot ? " ✗" : ""}`,
        ),
      );
    }
    wrap.append(el("div", "note", noteFor(f, dot, ext)));
    out.append(wrap);
  }
}

// What did THIS input exercise?
function noteFor(f: string, dot: number, ext: string) {
  if (dot === -1)
    return `No dot anywhere, so <code class='inl'>lastIndexOf(".")</code> is <b>-1</b> and the answer is <b>"none"</b>. Without that guard, <code class='inl'>split(".").pop()</code> would hand back the whole name.`;
  if (dot === f.length - 1)
    return `The last dot is the final character (index <b>${dot}</b>), so nothing follows it and the answer is <b>"none"</b>, not an empty string.${dot === 0 ? " Here it is also the first character, so the leading-dot rule and the trailing-dot rule meet: nothing after it wins." : ""}`;
  const bits = [
    `The last dot is at index <b>${dot}</b>, so the extension is everything from index ${dot + 1}: <b>${esc(q(ext))}</b>.`,
  ];
  if (dot === 0)
    bits.push(
      "A dot at index 0 still counts: a leading dot marks a hidden file, and the challenge treats what follows as its extension.",
    );
  if (f.indexOf(".") !== dot)
    bits.push(
      `There is more than one dot; the <b>last</b> wins, which is why the first-dot line gives <b>${esc(q(f.slice(f.indexOf(".") + 1)))}</b>.`,
    );
  if (ext !== ext.toLowerCase()) bits.push("The case is kept as written: no lowercasing anywhere.");
  return bits.join(" ");
}

// ── STEP — find the last dot, then reject or slice ───────────────────────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">getExtension</span>(<span class="tok" data-t="arg">filename</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> <span class="tok" data-t="dot">dot</span> = filename.<span class="tok" data-t="find"><span class="fn">lastIndexOf</span>(<span class="st">"."</span>)</span>;`,
  },
  {
    ln: 3,
    html: `  <span class="k">if</span> (<span class="tok" data-t="nodot">dot === -1</span>) <span class="k">return</span> <span class="tok" data-t="none1"><span class="st">"none"</span></span>;`,
  },
  {
    ln: 4,
    html: `  <span class="k">if</span> (<span class="tok" data-t="trail">dot === filename.length - 1</span>) <span class="k">return</span> <span class="tok" data-t="none2"><span class="st">"none"</span></span>;`,
  },
  {
    ln: 5,
    html: `  <span class="k">return</span> <span class="tok" data-t="ret">filename.<span class="fn">slice</span>(dot + 1)</span>;`,
  },
  { ln: 6, html: `}` },
];

function trace(f: string | number) {
  const name = String(f);
  const dot = name.lastIndexOf(".");
  const ext = getExtension(name);
  const result = q(ext);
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
    const vars: Record<string, unknown> = { filename: q(name) };
    if (line >= 2) vars["dot"] = dot;
    // The characters, with the last dot bracketed once it has been found.
    const chars = Array.from(name).map((ch, i) => (line >= 2 && i === dot ? "[.]" : ch));
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? result : undefined,
      frames: [
        {
          title: `getExtension(${q(name)})`,
          vars,
          changed: x.changed ?? [],
          structs: [
            { label: "characters", items: chars },
            ...(line >= 5
              ? [{ label: "extension", items: Array.from(name.slice(dot + 1)), newest: true }]
              : []),
          ],
          ret: x.done ? { value: result } : undefined,
        },
      ],
    });
  };

  S(
    1,
    name === ""
      ? `An empty filename comes in. It has no dot, so the answer will be "none".`
      : `The filename <b>${esc(q(name))}</b> comes in (${name.length} character${name.length === 1 ? "" : "s"}). The extension is whatever follows the <b>last</b> period, so the job is to find that one.`,
    { focus: "arg" },
  );
  S(
    2,
    dot === -1
      ? `<code class='inl'>lastIndexOf(".")</code> searches from the right and finds no dot anywhere, so it returns <b>-1</b>.`
      : `<code class='inl'>lastIndexOf(".")</code> searches from the right, so it stops at the final dot: index <b>${dot}</b>.${name.indexOf(".") !== dot ? ` <code class='inl'>indexOf</code> would have stopped at index ${name.indexOf(".")} and returned the wrong dot.` : ""}`,
    { focus: "find", changed: ["dot"] },
  );
  const nodot = dot === -1;
  S(
    3,
    nodot
      ? `<b>dot === -1</b> is true: there is no period, so there is no extension. Return <b>"none"</b>.`
      : `<b>dot === -1</b> is false: there is a dot at index ${dot}. Go on to check what follows it.`,
    {
      focus: nodot ? "none1" : "nodot",
      eval: { expr: `${dot} === -1`, val: nodot },
      ...(nodot ? { done: true } : {}),
    },
  );
  if (nodot) return steps;
  const trail = dot === name.length - 1;
  S(
    4,
    trail
      ? `<b>${dot} === ${name.length - 1}</b> is true: the dot is the last character, so nothing follows it. Return <b>"none"</b>, not <code class='inl'>""</code>.${dot === 0 ? " It is also the first character; a leading dot is only fine when something comes after it." : ""}`
      : `<b>${dot} === ${name.length - 1}</b> is false: ${name.length - 1 - dot} character${name.length - 1 - dot === 1 ? "" : "s"} follow the dot.${dot === 0 ? " The dot is at index 0, and that is fine: a leading dot does not cancel the extension, so a hidden file like this still has one." : ""}`,
    {
      focus: trail ? "none2" : "trail",
      eval: { expr: `${dot} === ${name.length - 1}`, val: trail },
      ...(trail ? { done: true } : {}),
    },
  );
  if (trail) return steps;
  S(
    5,
    `<code class='inl'>slice(${dot + 1})</code> keeps everything from index ${dot + 1} to the end: <b>${esc(q(ext))}</b>. The case is left exactly as written.`,
    { focus: "ret", done: true },
  );
  return steps;
}

export default {
  n: 92,
  id: "extension-extractor",
  title: "Extension Extractor",
  dates: ["2025-11-10"],
  statement: `Given a string representing a filename, return the extension of the file. The extension is the part of the filename after the last period (<code class="inl">.</code>). If the filename has no period, or ends with one, return <code class="inl">"none"</code>. Return the extension as it is written, preserving case. <span class="rule">Example: <code class="inl">getExtension("archive.tar.gz")</code> → <code class="inl">"gz"</code>.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(n)",
      approach: `Find the <b>last</b> dot with <code class='inl'>lastIndexOf</code> and slice after it. Two guards return <code class='inl'>"none"</code>: no dot at all (<code class='inl'>-1</code>), and a dot in the final position. A dot at index 0 is not a guard: <code class='inl'>.gitignore</code> is <code class='inl'>"gitignore"</code>. The red lines score two tempting shortcuts on the same name: the <b>first</b> dot (<code class='inl'>indexOf</code>) fails <code class='inl'>archive.tar.gz</code> and <code class='inl'>final.draft.</code>, and <code class='inl'>split(".").pop()</code> fails <code class='inl'>README</code> and <code class='inl'>final.draft.</code>. Type your own filename or pick a case; 1 to ${OFFICIAL} are freeCodeCamp's, case <b>7</b> (ours) is a lone dot.`,
      code: `// The extension follows the last dot; no dot, or a dot at the very end, means "none".
function getExtension(filename: string): string {
  const dot = filename.lastIndexOf(".");
  if (dot === -1) return "none";
  if (dot === filename.length - 1) return "none";
  return filename.slice(dot + 1);
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `Find the last dot, then two guards, then the slice. Start on <b>case 5</b> (<code class='inl'>archive.tar.gz</code>): <code class='inl'>lastIndexOf</code> lands on the second dot. <b>Case 2</b> returns on line 3 (no dot), <b>case 6</b> returns on line 4 (trailing dot), and <b>case 4</b> shows a dot at index 0 passing both guards. <b>Case 7</b> (ours) is a lone <code class='inl'>.</code>: at index 0, so the leading-dot rule would allow it, but it is also the last character, so line 4 wins. Type any filename, or pick a case; hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            type: "text",
            label: "filename =",
            value: "archive.tar.gz",
            presets: CASES.map((c) => c.s),
            hint: `${OFFICIAL} official, ${CASES.length - OFFICIAL} ours`,
          },
        }),
    },
  ],
} satisfies Challenge;
