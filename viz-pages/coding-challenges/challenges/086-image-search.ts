// #86 · Image Search — keep names containing the term, lowercasing only for the test.
// A filter, so the order of the input is the order of the output. Three things the official set pins down:
//   - the match is a substring test on the WHOLE file name: "sun" finds "Sunset.jpg" and "sunflower.jpeg"
//     (a prefix, wherever it sits is fine), and "PNG" finds "Moon.png" because the extension is part of the name.
//   - the compare is case-insensitive but the output is not rewritten: "Sunset.jpg" comes back as written.
//     So lowercase for the test only, never in the array you return.
//   - the order is the input's order, not alphabetical: "Sunset.jpg" before "sunflower.jpeg" is just where they sat.
// One shortcut goes wrong: name.includes(term) with no lowercasing. It passes case 1 and fails the other three,
// so it is shown as a red line under the list rather than as a second approach (it is a bug, not a strategy).
// ONE approach, deliberately. A regex built from the term (new RegExp(term, "i")) is the same filter with a
// different matcher, and it breaks on a term like "." or "(" unless you escape it. Same answer, same O(n * m),
// nothing on screen to watch differ (CONTRIBUTING Tier 3 §1-§3).
import { el, esc, mountDebugger } from "./lib/shared.js";
import type { Challenge, DbgStep } from "./lib/shared.js";
import { must } from "@viz/kit";

// The 4 official freeCodeCamp cases in the grader's order, then two of ours.
//   1 dog.png / cat.jpg / parrot.jpeg, "dog"      one hit, everything else misses
//   2 Sunset / Beach / sunflower, "sun"           capitals on the NAME side; two hits keep input order
//   3 Moon.png / sun.jpeg / stars.png, "PNG"      capitals on the TERM side; the match is in the extension
//   4 five names, "Cat"                           four hits; the term sits at the start, middle and end of a name
//   5 dog.png / cat.jpg, "bird"                   ours: nothing matches, so the answer is an empty array
//   6 photo.png / logo.pdf / logo.jpg, "O.P"      ours: the term spans the dot between name and extension
const CASES: { images: string[]; term: string; want?: string[] }[] = [
  { images: ["dog.png", "cat.jpg", "parrot.jpeg"], term: "dog", want: ["dog.png"] },
  {
    images: ["Sunset.jpg", "Beach.png", "sunflower.jpeg"],
    term: "sun",
    want: ["Sunset.jpg", "sunflower.jpeg"],
  },
  { images: ["Moon.png", "sun.jpeg", "stars.png"], term: "PNG", want: ["Moon.png", "stars.png"] },
  {
    images: ["cat.jpg", "dogToy.jpeg", "kitty-cat.png", "catNip.jpeg", "franken_cat.gif"],
    term: "Cat",
    want: ["cat.jpg", "kitty-cat.png", "catNip.jpeg", "franken_cat.gif"],
  },
  { images: ["dog.png", "cat.jpg"], term: "bird" },
  { images: ["photo.png", "logo.pdf", "logo.jpg"], term: "O.P" },
];
const OFFICIAL = 4; // CASES[0..3] are freeCodeCamp's; the rest are ours.

const hit = (name: string, term: string) => name.toLowerCase().includes(term.toLowerCase());
const search = (images: string[], term: string) => images.filter((n) => hit(n, term));
// The tempting shortcut: test the term as typed, with no lowercasing on either side.
const caseSensitive = (images: string[], term: string) => images.filter((n) => n.includes(term));
const same = (a: string[], b: string[]) => a.length === b.length && a.every((v, i) => v === b[i]);
const parse = (s: string) =>
  s
    .split(/[,\n]/u)
    .map((x) => x.trim())
    .filter((x) => x !== "");
const show = (a: string[]) => JSON.stringify(a);

// The name with the matched stretch wrapped in <mark>, or the plain name when there is none.
function marked(name: string, term: string) {
  const at = name.toLowerCase().indexOf(term.toLowerCase());
  // toLowerCase can change a string's length ("İ"); only slice when the indexes still line up.
  if (term === "" || at < 0 || name.toLowerCase().length !== name.length) return esc(name);
  return `${esc(name.slice(0, at))}<mark>${esc(name.slice(at, at + term.length))}</mark>${esc(name.slice(at + term.length))}`;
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
    .ims-wrap { display:flex; flex-direction:column; gap:12px; margin-top:10px; }
    .ims-list { display:flex; flex-direction:column; gap:4px; }
    .ims-row { display:flex; align-items:center; gap:10px; font:13px var(--mono); padding:5px 10px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); }
    .ims-row.miss { opacity:.45; }
    .ims-row.yes { border-color:var(--good); }
    .ims-n { color:var(--muted); width:2.2em; flex:none; }
    .ims-a { color:var(--text); flex:1; }
    .ims-a mark { background:none; color:var(--accent); font-weight:700; border-bottom:2px solid var(--accent); }
    .ims-k { color:var(--muted); font-size:12px; }
    .ims-r { font:12px var(--mono); padding:5px 10px; border-radius:7px; border:1px solid var(--border); background:var(--panel-2); color:var(--muted); align-self:flex-start; }
    .ims-r.hot { border-color:var(--danger); color:var(--danger); }
    .ims-r b { color:var(--text); }
    .ims-r.hot b { color:var(--danger); }
  `,
    ),
  );
}

function mount(host: HTMLElement) {
  ensureStyle();
  const ctl = el("div", "controls");
  const inp = el("input");
  inp.type = "text";
  inp.value = must(CASES[3]).images.join(", ");
  inp.style.width = "460px";
  const termInp = el("input");
  termInp.type = "text";
  termInp.value = must(CASES[3]).term;
  termInp.style.width = "120px";
  ctl.append(
    el("span", "ctl-label", "image names, comma-separated"),
    inp,
    el("span", "ctl-label", "term"),
    termInp,
  );
  const pre = el("div", "controls");
  CASES.forEach((cs, i) => {
    const b = el("button", "chip", `${i + 1}`);
    b.title = i < OFFICIAL ? "official freeCodeCamp case" : "ours";
    b.addEventListener("click", () => {
      inp.value = cs.images.join(", ");
      termInp.value = cs.term;
      render();
    });
    pre.append(b);
  });
  const out = el("div");
  host.append(ctl, pre, out);
  inp.addEventListener("input", render);
  termInp.addEventListener("input", render);
  render();

  function render() {
    const images = parse(inp.value);
    const term = termInp.value;
    const result = search(images, term);
    out.innerHTML = "";
    const idx = CASES.findIndex((cs) => cs.term === term && same(cs.images, images));
    const want = idx >= 0 && idx < OFFICIAL ? must(CASES[idx]).want : undefined;
    const wrap = el("div", "ims-wrap");

    const line = el("div", "result-line");
    line.append(
      el(
        "span",
        `badge ${want === undefined || same(want, result) ? "ok" : "no"}`,
        `imageSearch(${images.length} names, "${esc(term)}") → ${esc(show(result))}`,
      ),
    );
    if (want !== undefined)
      line.append(el("span", "more", "matches freeCodeCamp's expected output"));
    wrap.append(line);

    const rows = el("div", "ims-list");
    let kept = 0;
    images.forEach((n, i) => {
      const ok = hit(n, term);
      if (ok) kept++;
      const r = el("div", `ims-row ${ok ? "yes" : "miss"}`);
      r.append(
        el("span", "ims-n", ok ? `${i + 1}→${kept}` : `${i + 1}`),
        el("span", "ims-a", marked(n, term)),
        el("span", "ims-k", ok ? "kept" : "skipped"),
      );
      rows.append(r);
    });
    wrap.append(rows);

    const bad = caseSensitive(images, term);
    const hot = !same(bad, result);
    wrap.append(
      el(
        "div",
        `ims-r${hot ? " hot" : ""}`,
        `without lowercasing <b>${esc(show(bad))}</b>${hot ? " ✗" : ""}`,
      ),
    );
    wrap.append(el("div", "note", noteFor(images, term, result)));
    out.append(wrap);
  }
}

// What did THIS input exercise?
function noteFor(images: string[], term: string, result: string[]) {
  if (images.length === 0)
    return "No image names yet: the result is <code class='inl'>[]</code>. Type a few, or pick a case.";
  if (term === "")
    return `The empty term is a substring of every name, so all ${images.length} come back, in input order. Type a term to narrow it.`;
  const bits: string[] = [];
  if (result.length === 0)
    bits.push(
      `No name contains <b>${esc(term)}</b> in any capitalisation, so the filter keeps nothing and returns an empty array rather than <code class='inl'>undefined</code> or the input.`,
    );
  else
    bits.push(
      `${result.length} of ${images.length} names contain <b>${esc(term)}</b>, and they come out in the order they went in (the <b>from→to</b> column), not sorted.`,
    );
  if (result.some((n) => n !== n.toLowerCase() || term !== term.toLowerCase()))
    bits.push(
      "Capitals decide nothing (both sides are lowercased for the test) yet every kept name is returned exactly as typed.",
    );
  const dot = result.some((n) => {
    const d = n.lastIndexOf(".");
    const at = n.toLowerCase().indexOf(term.toLowerCase());
    return d >= 0 && at >= 0 && at + term.length > d;
  });
  if (dot)
    bits.push(
      "The highlighted stretch reaches into the extension: the term is tested against the whole file name, dot and extension included.",
    );
  return bits.join(" ");
}

// ── STEP — lowercase the term once, then test each name ──────────────────────
const SRC = [
  {
    ln: 1,
    html: `<span class="k">function</span> <span class="fn">imageSearch</span>(<span class="tok" data-t="arg">images, term</span>) {`,
  },
  {
    ln: 2,
    html: `  <span class="k">const</span> <span class="tok" data-t="needle">needle</span> = term.<span class="fn">toLowerCase</span>();`,
  },
  {
    ln: 3,
    html: `  <span class="k">const</span> <span class="tok" data-t="found">found</span> = [];`,
  },
  {
    ln: 4,
    html: `  <span class="k">for</span> (<span class="k">const</span> <span class="tok" data-t="name">name</span> <span class="k">of</span> images) {`,
  },
  {
    ln: 5,
    html: `    <span class="k">if</span> (<span class="tok" data-t="test">name.<span class="fn">toLowerCase</span>().<span class="fn">includes</span>(needle)</span>) {`,
  },
  {
    ln: 6,
    html: `      <span class="tok" data-t="push">found.<span class="fn">push</span>(name)</span>;`,
  },
  { ln: 7, html: `    }` },
  { ln: 8, html: `  }` },
  { ln: 9, html: `  <span class="k">return</span> <span class="tok" data-t="ret">found</span>;` },
  { ln: 10, html: `}` },
];

function trace(idx: number) {
  const cs = must(CASES[Math.max(1, Math.min(CASES.length, idx)) - 1]);
  const { images, term } = cs;
  const needle = term.toLowerCase();
  const result = search(images, term);
  const steps: DbgStep[] = [];

  const S = (
    line: number,
    note: string,
    x: {
      focus?: string;
      changed?: string[];
      eval?: { expr: string; val: boolean };
      done?: boolean;
      at?: number; // index of the name the loop is on; absent outside the loop
      kept?: number; // how many names are in `found` at this step
    } = {},
  ) => {
    // A name appears in the panel only once the line that declares it has run.
    const n = x.kept ?? 0;
    const vars: Record<string, unknown> = { term: `"${term}"` };
    if (line >= 2) vars["needle"] = `"${needle}"`;
    if (line >= 3) vars["found"] = n === 0 ? "[]" : `[${n} kept]`;
    if (x.at !== undefined) vars["name"] = `"${images[x.at]}"`;
    const structs: { label: string; items: string[]; newest?: boolean }[] = [
      { label: "images", items: images },
    ];
    if (line >= 3) {
      structs.push({ label: "found", items: result.slice(0, n), newest: line === 6 });
    }
    steps.push({
      line,
      note,
      focus: x.focus,
      eval: x.eval,
      done: x.done,
      result: x.done ? show(result) : undefined,
      frames: [
        {
          title: `imageSearch(images, "${term}")`,
          vars,
          changed: x.changed ?? [],
          structs,
          ret: x.done ? { value: show(result) } : undefined,
        },
      ],
    });
  };

  S(
    1,
    `${images.length} name${images.length === 1 ? "" : "s"} come in with the term <b>"${esc(term)}"</b>. Keep the ones that contain it, ignoring case, and hand them back in the order they arrived.`,
    { focus: "arg" },
  );
  S(
    2,
    `Lowercase the term <b>once</b>, here, instead of on every name. It becomes <b>"${esc(needle)}"</b>${term === needle ? " (it was already lowercase)" : `, so the capitals in <b>${esc(term)}</b> can no longer cause a miss`}.`,
    { focus: "needle", changed: ["needle"] },
  );
  S(
    3,
    `<code class='inl'>found</code> starts empty. It is a separate array that collects the original names, which is why lowercasing in the test below can never change what is returned.`,
    { focus: "found", changed: ["found"] },
  );
  let kept = 0;
  images.forEach((name, i) => {
    S(
      4,
      `Next name: <b>${esc(name)}</b> (${i + 1} of ${images.length}). The loop walks the input front to back, which is what keeps the output in input order.`,
      { focus: "name", changed: ["name"], at: i, kept },
    );
    const ok = hit(name, term);
    S(
      5,
      ok
        ? `Lowercased, the name is <b>${esc(name.toLowerCase())}</b> and it contains <b>${esc(needle)}</b>, so it passes${name.toLowerCase().lastIndexOf(".") >= 0 && name.toLowerCase().indexOf(needle) + needle.length > name.lastIndexOf(".") ? ` (the match reaches into the extension, which counts: the test sees the whole name)` : ""}.`
        : `Lowercased, <b>${esc(name.toLowerCase())}</b> has no <b>${esc(needle)}</b> anywhere in it, so it fails the test and is skipped.`,
      {
        focus: "test",
        at: i,
        kept,
        eval: { expr: `"${name.toLowerCase()}".includes("${needle}")`, val: ok },
      },
    );
    if (ok) {
      kept++;
      S(
        6,
        `Push the <b>original</b> <b>${esc(name)}</b>, not the lowercased copy, so ${name === name.toLowerCase() ? "it comes back exactly as it went in" : "its capitals survive"}. found now holds ${kept}.`,
        { focus: "push", changed: ["found"], at: i, kept },
      );
    }
  });
  S(
    9,
    `Every name has been tested once. <b>Return</b> <b>${esc(show(result))}</b>${result.length === 0 ? ": nothing matched, and an empty array is the right answer for that" : `: ${result.length} of ${images.length} kept, in input order`}.`,
    { focus: "ret", done: true, kept },
  );
  return steps;
}

export default {
  n: 86,
  id: "image-search",
  title: "Image Search",
  dates: ["2025-11-04"],
  statement: `Given an array of image names and a search term, return an array of the image names that contain the search term. Ignore the case when matching, and return the images in the same order they appear in the input array. <span class="rule">Example: <code class="inl">imageSearch(["Sunset.jpg", "Beach.png", "sunflower.jpeg"], "sun")</code> → <code class="inl">["Sunset.jpg", "sunflower.jpeg"]</code>.</span>`,
  variants: [
    {
      name: "Solution",
      cost: "O(n * m)",
      approach: `Filter the names, testing each one with a lowercased <code class='inl'>includes</code> against a lowercased term. Lowercase inside the test and keep the original strings in the result, so <code class='inl'>Sunset.jpg</code> comes back with its capital. The red line under the list scores the tempting shortcut, a plain <code class='inl'>includes</code> with no lowercasing, on the same input: it only survives case 1, because every other official case has a capital on one side. Case 3 matches on the <b>extension</b> (<code class='inl'>PNG</code>), since the term is tested against the whole name. Case <b>5</b> (ours) matches nothing and returns <code class='inl'>[]</code>; case <b>6</b> (ours) uses a term that spans the dot. Type your own names and term, or pick a case; 1 to ${OFFICIAL} are freeCodeCamp's.`,
      code: `// Keep the names that contain the term, ignoring case. Originals are returned untouched.
function imageSearch(images: string[], term: string): string[] {
  const needle = term.toLowerCase();
  return images.filter((name) => name.toLowerCase().includes(needle));
}`,
      mount,
    },
    {
      name: "Step through",
      cost: "line-by-line",
      approach: `The term is lowercased once, then a loop tests each name (lines 4 and 5) and pushes the original on a pass (line 6). Start on <b>case 2</b>: <code class='inl'>Sunset.jpg</code> and <code class='inl'>sunflower.jpeg</code> both pass, and the one in between does not, so the output order is the input order. <b>Case 3</b> passes on the extension, <b>case 5</b> (ours) never reaches line 6 and returns an empty array, and <b>case 6</b> (ours) matches across the dot. Hit <b>Step</b>, drag the scrubber, or press <b>Auto</b>.`,
      mount: (host) =>
        mountDebugger(host, {
          source: SRC,
          trace,
          input: {
            label: "case =",
            value: 2,
            min: 1,
            max: CASES.length,
            presets: CASES.map((_, i) => i + 1),
            hint: `1-${CASES.length}: 1-${OFFICIAL} official, ${CASES.length - OFFICIAL} ours`,
          },
        }),
    },
  ],
} satisfies Challenge;
