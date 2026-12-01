// fetch-official.mjs — refresh `official-tests.json`, the vendored copy of every
// official freeCodeCamp assertion the gallery is graded against.
//
//   node fetch-official.mjs
//
// `check.mjs` runs those assertions against each variant's `code` (CONTRIBUTING
// Tier 1 §3). It must stay hermetic — no network, no deps — so the tests are
// vendored here rather than fetched at check time. This script is the only part
// that touches the network, and you only run it when adding a challenge.
//
// It derives the dates to fetch from the modules themselves (`dates[0]` of every
// freeCodeCamp entry), so a new module's fixture is picked up automatically.
import { readFile, writeFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { stripTypeScriptTypes } from "node:module";

const HERE = dirname(fileURLToPath(import.meta.url));
const API = "https://api.freecodecamp.org/daily-coding-challenge/date/";

// Same stub trick check.mjs uses — modules import ./lib/shared.js, which imports
// /_kit/viz.js, a path only the dev server resolves.
globalThis.document = {
  head: { append() {} },
  createElement: () => ({ classList: { toggle() {}, add() {}, remove() {} }, append() {}, querySelectorAll: () => [], style: {} }),
  querySelectorAll: () => [],
};
// `@viz/kit` is a bare specifier (an import map in the browser); a data: module can't resolve it.
const KIT_URL = "data:text/javascript," + encodeURIComponent(`
export function must(value, what = "value") { if (value == null) throw new TypeError("missing " + what); return value; }
export const $ = () => null; export const $$ = () => []; export const esc = (s) => s;
export const saveHash = () => {}; export const loadHash = () => ({}); export const need = must;
`);
const STUB_URL = "data:text/javascript," + encodeURIComponent(`
export { must } from "${KIT_URL}";
export const el = () => ({ append() {}, classList: { toggle() {} } });
export const esc = (s) => s; export const hl = (s) => s; export const codeBlock = (s) => s;
export const mountDebugger = () => {}; export const mountGallery = () => {};
export const $ = () => null; export const $$ = () => [];
`);

// Same loader as check.mjs: a challenge may import siblings under lib/ (a model, a trace),
// and a data: module cannot resolve a relative import, so each is inlined as a data: URL too.
const LIB = join(HERE, "challenges", "lib");
async function dataUrlOf(code) {
  const imports = [...code.matchAll(/from\s+["']\.\/(?:lib\/)?([\w-]+)\.js["']/g)];
  let patched = stripTypeScriptTypes(code).replaceAll(/from\s+["']@viz\/kit["']/g, `from "${KIT_URL}"`);
  for (const [whole, name] of imports) {
    const target = name === "shared" ? STUB_URL : await dataUrlOf(await readFile(join(LIB, `${name}.ts`), "utf8"));
    patched = patched.replace(whole, `from "${target}"`);
  }
  return "data:text/javascript," + encodeURIComponent(patched);
}

const files = (await readdir(join(HERE, "challenges"))).filter((f) => f.endsWith(".ts")).sort();
const wanted = new Map(); // date -> challenge number, for a friendlier failure message

for (const file of files) {
  const src = await readFile(join(HERE, "challenges", file), "utf8");
  const mod = (await import(await dataUrlOf(src))).default;
  if ((mod.source || "fcc") !== "fcc") continue; // LeetCode et al. have no daily API
  for (const d of mod.dates) wanted.set(d, mod.n);
}

const out = {};
for (const [date, n] of [...wanted].sort()) {
  const res = await fetch(API + date);
  if (!res.ok) { console.error(`  ✗ #${n} ${date}: HTTP ${res.status}`); continue; }
  const j = await res.json();
  // The seed declares the exact function name the grader calls.
  const fn = j.javascript.challengeFiles[0].contents.match(/function\s+(\w+)/)?.[1];
  out[date] = {
    n: j.challengeNumber,
    title: j.title,
    fn,
    // testString is the LITERAL assertion the grader runs — keep it verbatim.
    tests: j.javascript.tests.map((t) => ({
      text: t.text.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(),
      assert: t.testString,
    })),
  };
  console.log(`  ✓ #${j.challengeNumber} ${date} ${j.title} — ${out[date].tests.length} tests → ${fn}()`);
}

await writeFile(join(HERE, "official-tests.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`\n  wrote official-tests.json — ${Object.keys(out).length} dates\n`);
