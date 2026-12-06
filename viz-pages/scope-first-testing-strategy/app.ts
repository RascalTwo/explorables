declare global {
  interface Window {
    closeAppendix: () => void;
    apxCloseDrawer: () => void;
  }
}
export {};
/* ============================ DATA ============================ */

const ACTS = [
  {
    id: 0,
    kick: "Act 0 · The hook",
    t: "3 test styles fighting. The lazy one wins. You ship false confidence.",
    s: "This is not a slide deck — it is a running stack you git clone and `make up`. Everything shown is real, not asserted.",
    aud: "Everyone · 3 min",
    render: renderArch,
    notes: [
      [
        "SAY",
        `We've been writing three different <i>styles</i> of test that fight each other. The easiest — mock everything in Cypress — quietly crowds out the honest style. That's <b>Gresham's law applied to tests: bad tests drive out good</b>. The result is a suite that's green and lying. This POC is the antidote, and it is a full running stack, not slides.`,
      ],
      [
        "POINT",
        "The frontend fans out to TWO independent Java services — Backend API and BFF — and BOTH validate Keycloak JWTs independently. The BFF never calls the Backend API. That shape is why the coverage story later must prove the fan-out is <i>exercised</i>, not just drawn.",
      ],
    ],
  },

  {
    id: 1,
    kick: "Act 1 · The pain, felt",
    t: "The lazy path isn't just slow. It's unstable.",
    s: "A real legacy-style fully-mocked Cypress spec vs. the same user-visible behavior at component scope. Don't rush this — it's the most persuasive moment in the demo.",
    aud: "Engineers · 5 min",
    render: renderGresham,
    notes: [
      [
        "SAY",
        `Here's the failure mode — not described, <b>demonstrated</b>. This real legacy spec <code>cy.intercept</code>-mocks everything: auth and the whole backend. It's the "easy" style. Watch what easy costs.`,
      ],
      [
        "SAY",
        `≈ <b>27× faster</b> whole-run; ~1000× per-test. But speed isn't the punchline. The fully-mocked keycloak SPA was so brittle under pure cy.intercept that <b>the browser renderer crashed — OOM — before the flow could even go green</b>. The lazy path is slow AND unstable AND flaky. Yet it proliferates because it's easiest <i>today</i>. That's Gresham's law.`,
      ],
      [
        "POINT",
        `The real question this POC answers: how do you make the honest test the <i>easy</i> test — mechanically, not by willpower or PR nags? The worst offender is kept as a quarantined exhibit — <code>describe.skip</code>, parked outside the spec pattern so it can never run in CI.`,
      ],
    ],
  },

  {
    id: 2,
    kick: "Act 2 · The strategy",
    t: "Three tiers, by scope — and Gresham defended by machines, not manners.",
    s: "The conceptual core. Three tabs: the scope pyramid, the waterfall heuristic, and the four disciplines that make it work in a real shared-data org.",
    aud: "Engineers · 8 min",
    render: renderStrategy,
    notes: [
      [
        "SAY",
        `Three tiers. The axis is <b>scope</b> — what am I testing? — not fidelity. Why? Authors already think in scope. Fidelity is a consequence of scope, not a separate dial. And scopes <i>don't compete</i>: a hook test can't crowd out a journey test. The only place Gresham bites is within a scope — and that door is closed mechanically.`,
      ],
      [
        "SAY",
        `The keystone: file shape constrains the tier (a journey IS a cypress/e2e/*.cy.ts). The @justification ESLint rule fails CI on un-justified cy.intercept. Every story must carry a visual baseline or CI fails. The lazy path isn't discouraged — it's unrepresentable or CI-blocked.`,
      ],
      [
        "POINT",
        `The four disciplines are the <b>bridge</b>, not the cure. The cure is ephemeral per-PR envs — multi-quarter infra (ADR-0013). The disciplines make the strategy deployable <i>today</i> under the shared-mutable-DB constraint.`,
      ],
    ],
  },

  {
    id: 3,
    kick: "Act 3 · Guided code + live",
    t: "Every principle, now as real files and real commands.",
    s: "Phase by phase. This is where credibility is won — the tracer-bullet reads like prose and runs against real everything in under 10 seconds.",
    aud: "Engineers · 15–20 min",
    render: renderPhases,
    notes: [
      [
        "SAY",
        `Read the tracer-bullet on screen top to bottom. Every Given/When/Then names the ADR or discipline it proves. The strategy is legible <i>in the test</i> — a new dev learns the rules by osmosis.`,
      ],
      [
        "SAY",
        `Honesty beat (engineers love this): the original plan was programmatic ROPC token injection. It DIDN'T WORK — the keycloak-js login-required SPA has no token-injection seam. We hit that wall at the Phase 1 gate, pivoted to cy.origin + cy.session, and documented it as strategic interruption #1 in ADR-0004 amended. We don't hide dead ends.`,
      ],
      [
        "POINT",
        `Phase 5 live: add a bare cy.intercept → <code>lint</code> FAILS. The lazy move doesn't compile. That's the whole game.`,
      ],
    ],
  },

  {
    id: 4,
    kick: "Act 4 · Honest scorecard",
    t: "Did it work — including what broke?",
    s: "Engineers trust a scorecard with real failures more than an all-green one. This act earns the right to talk to leadership.",
    aud: "Engineer → leadership bridge · 5 min",
    render: renderScore,
    notes: [
      [
        "SAY",
        `The POC defined success up front as a checklist AND defined what a "strategic problem" outcome would look like. None of the five strategic-problem tripwires fired. The two realized risks were KNOWN risks with PRE-WRITTEN fallbacks.`,
      ],
      [
        "SAY",
        `That's what "de-risked" means — not "nothing went wrong," but "what went wrong was anticipated and contained." We also tracked every docs-gap interruption during AI-led build: target 0, acceptable ≤2. Docs quality measured, not asserted.`,
      ],
      [
        "POINT",
        `Deferred items are <i>choices</i>, not gaps: Pact (ADR-0012), ephemeral envs (ADR-0013), Cypress-vs-Playwright (ADR-0010). Now — what does this mean for the business?`,
      ],
    ],
  },

  {
    id: 5,
    kick: "Act 5 · Leadership translation",
    t: "The same artifacts engineers just validated — in money, risk, and time.",
    s: "No new demos. Reframe. The credibility was earned in Acts 1–4; this converts it into a decision.",
    aud: "Higher-ups · 7 min",
    render: renderLeader,
    notes: [
      [
        "SAY",
        `Today our suite is green and partially lying. The easy mocked test crowds out the honest one — Gresham. The cost is concrete: escaped defects, a slowly rotting asset, and a re-run tax on every CI failure.`,
      ],
      [
        "SAY",
        `We're not selling a silver bullet. Two dependencies needed care; both contained with documented fallbacks. The real fix for shared-env testing is ephemeral environments — a multi-quarter investment we are NOT hiding. The four disciplines are the low-cost bridge that makes this deployable now.`,
      ],
      [
        "POINT",
        `Pick the ask for the room: adopt on new work (enforcement is automated, won't decay) · fund the scoped production-migration follow-up · put ephemeral envs on the roadmap as the long-term cure.`,
      ],
    ],
  },
];

/* ============================ RENDERERS ============================ */
function renderArch() {
  return `<div class="card" style="background:transparent;border:0;padding:0">
  <svg viewBox="0 0 900 470" role="img" aria-label="Dual fan-out architecture">
    <!-- frontend -->
    <rect class="node fe" x="350" y="20" width="200" height="64" rx="12"/>
    <text class="nlab" x="450" y="46">Frontend</text>
    <text class="nsub" x="450" y="66">React 19 + Vite SPA · calls BOTH</text>
    <!-- edges FE -> API / BFF -->
    <path class="edge gql flow" d="M410 84 C 360 150, 250 170, 200 210"/>
    <path class="edge gql flow" d="M490 84 C 540 150, 650 170, 700 210"/>
    <text class="elab" x="285" y="150">GraphQL</text>
    <text class="elab" x="615" y="150">GraphQL</text>
    <!-- Backend API -->
    <rect class="node api" x="80" y="210" width="240" height="78" rx="12"/>
    <text class="nlab" x="200" y="240">Backend API</text>
    <text class="nsub" x="200" y="260">Spring + GraphQL · independent</text>
    <text class="nsub" x="200" y="277">owns Member / User / Note</text>
    <!-- BFF -->
    <rect class="node bff" x="580" y="210" width="240" height="78" rx="12"/>
    <text class="nlab" x="700" y="240">BFF</text>
    <text class="nsub" x="700" y="260">Spring + GraphQL · no DB</text>
    <text class="nsub" x="700" y="277">owns currentUser + mySession</text>
    <!-- forbidden edge: BFF never calls Backend API (harvested from architecture view) -->
    <path class="edge" stroke="#ef476f" stroke-width="2" stroke-dasharray="3 7" d="M320 249 H 580"/>
    <g transform="translate(450,249)">
      <circle r="14" fill="#1a0a10" stroke="#ef476f" stroke-width="2"/>
      <path d="M-5.5,-5.5 L5.5,5.5 M5.5,-5.5 L-5.5,5.5" stroke="#ef476f" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    </g>
    <text class="elab" x="450" y="226" fill="#ef476f">BFF never calls Backend API</text>
    <!-- API -> DB -->
    <path class="edge flow" d="M200 288 L 200 360"/>
    <rect class="node db" x="120" y="360" width="160" height="58" rx="12"/>
    <text class="nlab" x="200" y="388">SQL Server 2022</text>
    <text class="nsub" x="200" y="406">Flyway-seeded refs</text>
    <!-- Keycloak + JWT validation -->
    <rect class="node kc" x="380" y="360" width="220" height="58" rx="12"/>
    <text class="nlab" x="490" y="388">Keycloak (real OIDC)</text>
    <text class="nsub" x="490" y="406">realm: poc</text>
    <path class="edge jwt" d="M300 249 C 360 320, 410 340, 440 360"/>
    <path class="edge jwt" d="M600 249 C 540 320, 540 340, 520 360"/>
    <text class="elab" x="360" y="330" fill="#ffd166">JWT aud=backend-api</text>
    <text class="elab" x="640" y="330" fill="#ffd166">JWT aud=bff</text>
  </svg>
  <div class="grid" style="grid-template-columns:repeat(3,1fr);margin-top:20px">
    <div class="card"><h4>Sibling, not layered</h4><div class="mut" style="font-size:13.5px;line-height:1.6">The BFF does <b class="cy">not</b> call the Backend API. The frontend fans out to both. Both validate Keycloak JWTs <b class="cy">independently</b>.</div></div>
    <div class="card"><h4>One command</h4><div class="mono cy" style="font-size:15px">make up</div><div class="mut" style="font-size:13px;margin-top:6px">5 containers healthy &lt; 90s. Nothing mocked. Real React → 2 real Java services → real MSSQL → real Keycloak.</div></div>
    <div class="card"><h4>Why this shape matters</h4><div class="mut" style="font-size:13.5px;line-height:1.6">Coverage later must <b class="cy">prove</b> the fan-out is exercised — BFF coverage non-zero from one E2E run — not just diagrammed.</div></div>
  </div></div>`;
}

function renderGresham() {
  return `<div class="grid" style="grid-template-columns:1.4fr 1fr;align-items:start">
   <div class="card">
    <h4>Whole-run wall-clock · same user-visible behavior</h4>
    <div class="ghold">
      <div class="gcol"><div class="gbar bad" id="gb1" style="height:0">
        <span class="v">214s</span><div class="oom">⚠ browser OOM — crashed before green</div></div>
        <div class="glab"><b class="red">Fully-mocked Cypress</b><span>cy.intercept auth + all backend · the "easy" style</span></div></div>
      <div class="gcol"><div class="gbar good" id="gb2" style="height:0">
        <span class="v">7.95s</span></div>
        <div class="glab"><b class="grn">Storybook play()</b><span>component scope · in-browser Vitest + MSW</span></div></div>
    </div>
   </div>
   <div style="display:flex;flex-direction:column;gap:14px">
    <div class="card"><h4>Per-test duration</h4>
      <div class="big grn">219<span style="font-size:.4em" class="mut"> ms</span></div>
      <div class="mut" style="margin-top:6px;font-size:13px">vs. the whole 214s mocked run. ≈ <b class="cy">27×</b> faster whole-run; <b class="cy">~1000×</b> per-test.</div></div>
    <div class="card"><h4>The real punchline</h4>
      <div style="font-size:14px;line-height:1.6">Not just slow — <b class="red">unstable</b>. The mocked keycloak SPA was brittle enough to <b class="red">OOM-crash the renderer</b> before the flow went green. The lazy path is hard to write, slow to run, and flaky when it runs — yet it <i>proliferates</i> because it's easiest today.</div></div>
    <div class="card" style="border-color:#3a2740;background:#1a121c">
      <h4 class="amb">Gresham's law of testing</h4>
      <div style="font-size:14px;line-height:1.6">Bad tests drive out good. The cure isn't discipline — it's making the honest test the <b class="cy">easy</b> one. That's the rest of this demo.</div></div>
   </div>
  </div>`;
}

const TIERS = {
  t3: {
    nm: "Cypress E2E",
    scope: "Above component — a user journey",
    glob: "cypress/e2e/*.cy.ts",
    tool: "Cypress · real everything",
    body: "Real Keycloak (cy.origin + cy.session), real BFF + Backend API, real MSSQL. Reference-record assertions. cy.intercept allowed only under @justification. <b class='cy'>DEFAULT for user-facing flow.</b>",
  },
  t2: {
    nm: "Storybook play()",
    scope: "At component — one component, isolated",
    glob: "src/**/*.stories.tsx",
    tool: "Storybook 10 · Vitest Browser Mode",
    body: "One component, controllable props. Each story is <b>triple duty</b>: catalog entry (designers) + interaction test (CI) + visual-regression baseline. Real browser, same Testing-Library API as RTL.",
  },
  t1: {
    nm: "Vitest + RTL",
    scope: "Below component — hook / util / parser",
    glob: "src/**/*.test.ts(x)",
    tool: "Vitest · jsdom",
    body: "Pure logic, hooks, date math. MSW at the network boundary (vi.mock as narrow escape hatch). ~50ms/test — speed preserved where the suites are largest.",
  },
};
function renderStrategy() {
  return `<div class="tabs">
    <div class="tab on" data-sub="poster">✦ The whole philosophy</div>
    <div class="tab" data-sub="pyr">▲ Scope pyramid</div>
    <div class="tab" data-sub="fall">⤓ The waterfall</div>
    <div class="tab" data-sub="disc">◆ Four disciplines</div>
    <div class="tab" data-sub="mech">⚙ Mechanical Gresham defense</div></div>

  <div class="sub on" id="s-poster">
    <p class="mut" style="margin:-2px 0 10px;font-size:13.5px">High-fidelity by default. Three tiers split by <b class="cy">scope, not fidelity</b> — drop a tier only when scope genuinely narrows, never because mocking is convenient. <span style="opacity:.8">Drill into any facet with the tabs above.</span></p>
    <svg viewBox="0 0 1280 800" role="img" aria-label="The spirit of the strategy">
      <defs>
        <marker id="ph-am" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#8b93a7"/></marker>
        <linearGradient id="ph-cascade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffd166"/><stop offset=".5" stop-color="#4cc9f0"/><stop offset="1" stop-color="#b692f6"/>
        </linearGradient>
      </defs>
      <text class="reg" x="200" y="92" text-anchor="middle">The decision (waterfall heuristic)</text>
      <text class="reg" x="650" y="92" text-anchor="middle">Three tiers, by scope — fidelity cascades down</text>
      <text class="reg" x="1075" y="92" text-anchor="middle">Why strict assertions survive shared data</text>
      <path d="M398,120 L398,512" stroke="url(#ph-cascade)" stroke-width="7" fill="none" marker-end="url(#ph-am)" opacity=".85"/>
      <text class="arrowlbl" x="388" y="320" text-anchor="middle" transform="rotate(-90 388 320)">drop a tier only when scope narrows</text>
      <g id="ph-bands"></g>
      <g id="ph-pills"></g>
      <g id="ph-shields"></g>
      <text class="tide" x="640" y="566" text-anchor="middle">▲ the Gresham failure mode: cheap mocked tests drive out high-fidelity ones — the reason this exercise exists</text>
      <g id="ph-wall"></g>
      <text class="reg" x="640" y="700" text-anchor="middle" style="fill:#ef476f">Gresham's law — defended mechanically, not socially</text>
      <line x1="80" y1="726" x2="1200" y2="726" stroke="#2a3142"/>
      <text class="foot" x="80" y="754"><tspan style="fill:#ef476f;font-weight:700">disease</tspan> shared mutable envs · <tspan style="fill:#ffd166;font-weight:700">canonical cure</tspan> ephemeral env per PR (multi-quarter, out of scope) · <tspan style="fill:#06d6a0;font-weight:700">the bridge (this strategy)</tspan> four disciplines + reference records + per-env hook + Testcontainers — ADR-0013</text>
      <text class="foot" x="80" y="780"><b>Primary signal:</b> workflow coverage &gt; line coverage (ADR-0009). Line % proves the merge mechanics fired — it is not the goal.</text>
    </svg>
  </div>

  <div class="sub" id="s-pyr">
    <div class="grid" style="grid-template-columns:1fr 1fr;align-items:center">
     <div class="pyr">
       <div class="tier t3" data-t="t3">Journey&nbsp;&nbsp;◀ default<small>Cypress E2E · cypress/e2e/*.cy.ts</small></div>
       <div class="tier t2" data-t="t2">At component<small>Storybook play() · *.stories.tsx</small></div>
       <div class="tier t1" data-t="t1">Below component<small>Vitest + RTL · *.test.ts(x)</small></div>
     </div>
     <div class="card" id="tierbox"></div>
    </div>
    <p class="mut" style="margin-top:14px;font-size:13.5px">Axis is <b class="cy">scope</b>, not fidelity — because authors already think in scope, fidelity follows from it, and <b>scopes don't compete</b> (the structural Gresham defense). Click a tier.</p>
  </div>

  <div class="sub" id="s-fall">
   <div class="card"><h4>Scope-based waterfall — start at Cypress, drop down deliberately</h4>
   <pre class="mono" style="font-size:13.5px;line-height:1.7;color:#c7cde0">What scope am I testing?
│
├── pure function (no React/DOM) ───────────▶ <span class="cy">Vitest</span>
├── hook / util / below-component logic ─────▶ <span class="cy">Vitest + RTL</span>
├── one component's render or interaction ───▶ <span class="vio">Storybook (play() if asserting)</span>
└── a user journey (login→nav→act→assert) ───▶ <span class="grn">Cypress E2E</span>  ◀ DEFAULT</pre>
   <div class="kv"><span class="k">OK</span><span><i>"12 component variants → Storybook so they're also catalogued."</i> · <i>"date-format logic, no React → Vitest."</i></span></div>
   <div class="kv"><span class="k red">NOT OK</span><span class="red"><i>"E2E felt slow to write so I made it a component test."</i> ← the Gresham slide, PR-blocked.</span></div>
   </div>
  </div>

  <div class="sub" id="s-disc">
   <div class="grid" style="grid-template-columns:1fr 1fr">
    ${[
      [
        "1 · Reference records are read-only",
        "A small documented stable set (docs/reference-records.yaml) you assert <i>against</i> but never <i>mutate</i>.",
      ],
      [
        "2 · Per-run unique names",
        "Anything created is <span class='mono'>e2e-disposable-{type}-${'$'}{runId}</span> — residue accumulates but never collides on UNIQUE constraints.",
      ],
      [
        "3 · Scoped-by-unique-ID assertions",
        "Assert what you made by exact id/content, never by row position. Residue-proof, even for mutation flows.",
      ],
      [
        "4 · Membership-style aggregates",
        '"Acme is <i>in</i> the list" — never "the count is exactly 2." Visible aggregates drift; membership doesn\'t.',
      ],
    ]
      .map(
        (d) =>
          `<div class="card"><h4 class="cy">${d[0]}</h4><div style="font-size:13.5px;line-height:1.6">${d[1]}</div></div>`,
      )
      .join("")}
   </div>
   <p class="mut" style="margin-top:14px;font-size:13.5px">All four must hold <b>simultaneously</b>. This is the <b class="cy">bridge</b> for shared mutable dev/QA DBs — not the cure. The cure (ephemeral per-PR envs) is multi-quarter infra, ADR-0013. Deployable <i>today</i> at low cost.</p>
  </div>

  <div class="sub" id="s-mech">
   <div class="grid" style="grid-template-columns:repeat(3,1fr)">
    <div class="card"><h4>File shape = the tier</h4><div style="font-size:13.5px;line-height:1.6">A journey <b>is</b> a <span class="mono cy">cypress/e2e/*.cy.ts</span>. You can't accidentally write a mocked-everything test in a tier whose identity is "real everything."</div></div>
    <div class="card"><h4>@justification lint gate</h4><div style="font-size:13.5px;line-height:1.6">A <span class="mono">cy.intercept</span> in cypress/e2e without a ≥20-char <span class="mono">/** @justification */</span> JSDoc <b class="red">fails CI</b>. (Run live in Act 3.5.)</div></div>
    <div class="card"><h4>Visual-coverage gate</h4><div style="font-size:13.5px;line-height:1.6"><span class="mono">the visual-coverage gate</span> <b class="red">fails CI</b> if any *.stories.tsx lacks a toMatchScreenshot.</div></div>
   </div>
   <p style="margin-top:14px;font-size:15px">The lazy path isn't <i>discouraged</i> — it's <b class="cy">unrepresentable</b> or <b class="red">CI-blocked</b>. Gresham can't operate when the bad move doesn't compile.</p>
  </div>`;
}

const PHASES = [
  {
    n: "Phase 0",
    nm: "Stack is real",
    watch:
      "Every container healthy and the app served for real: SPA → two back-end services → a real SQL database → a real identity provider. Nothing mocked.",
    say: "Real everything. Hold that thought — it's the whole point of the journey tier.",
  },
  {
    n: "Phase 1",
    nm: "Tracer-bullet",
    watch:
      "A real login driven once, both services hit, GREEN in under 10s. Every Given/When/Then on screen names the discipline it proves.",
    say: "Real auth + dual fan-out + real SQL, under 10s. THIS is the default tier. The mocked path took 214s and crashed. Gresham reversed.",
  },
  {
    n: "Phase 2",
    nm: "Storybook triple-duty",
    watch:
      "Unit and Storybook test projects run together; play() executes in a REAL browser, green. One file = catalog + interaction test + visual baseline.",
    say: "219ms for the same behavior the 214s monster covered — at component scope, where it belongs.",
  },
  {
    n: "Phase 3",
    nm: "Coverage, one run",
    watch:
      "One dashboard combining the frontend and both back-end services. The cross-service resolver shows NON-ZERO — proof the fan-out is exercised, not drawn. Zero SaaS, works offline.",
    say: "Merge coverage ahead of time — it takes minutes. Open the pre-baked report.",
  },
  {
    n: "Phase 4",
    nm: "Offline debug",
    watch:
      "An HTML report with embedded video and screenshots; drag a trace into a self-hosted player for time-travel DOM, network and console — fully offline.",
    say: "Honesty beat: the trace recorder is unmaintained. Fail-soft and not primary; four maintained artifacts carry the load. Documented before it bit.",
  },
  {
    n: "Phase 5",
    nm: "Enforced, not suggested",
    watch:
      "Add a bare cy.intercept → lint FAILS, a written justification is required. The visual-coverage gate would fail CI if a story lacked a baseline. Strategy enforced by CI, not vibes.",
    say: "The keystone, live. The lazy move doesn't compile. Which journeys are covered is the primary signal.",
  },
];
function renderPhases() {
  return `<div class="steps">${PHASES.map(
    (p, i) =>
      `<div class="step ${i === 0 ? "on" : ""}" data-p="${i}"><div class="n">${p.n}</div><div class="nm">${p.nm}</div></div>`,
  ).join("")}</div>
  <div id="pbox"></div>`;
}
function phaseBox(i: number) {
  const p = PHASES[i]!;
  return `<div class="pdetail">
    <div class="card">
      <h4>What it shows</h4>
      <div class="kv"><span class="k">Watch&nbsp;for</span><span style="font-size:13.5px;line-height:1.55">${p.watch}</span></div>
      <div class="kv"><span class="k">Why</span><span class="vio" style="font-size:13.5px;line-height:1.55">${p.say}</span></div>
    </div></div>`;
}

function renderScore() {
  const worked = [
    "Tracer-bullet: real auth + dual fan-out, &lt;10s, deterministic ×10 (via the 4 disciplines, not DB reset)",
    "Legacy mocked → Storybook: ≥5× target met by ≈27×",
    "One E2E run → unified whole-app coverage; BFF non-zero; zero SaaS; offline",
    "Failure → offline debug bundle + time-travel player",
    "Gresham defended mechanically — lint + visual-coverage CI-blocking",
  ];
  const broke = [
    "ROPC auth didn't work → pivoted to cy.origin + cy.session; documented as strategic interruption #1 (ADR-0004 amended)",
    "the trace recorder was unmaintained → made it work under Cypress 15, fail-soft, primary-not-required, fallback pre-authorized",
  ];
  const defer = [
    "Pact / consumer-driven contracts → adopted, deferred (ADR-0012)",
    "Ephemeral per-PR envs → the real cure; 4 disciplines are the explicit bridge (ADR-0013)",
    "Cypress vs Playwright → deferred; Cypress is org-standard (ADR-0010)",
  ];
  return `<div class="sc">
    <div class="card"><h4 class="grn">What worked</h4><ul>${worked.map((x) => `<li><span class="tick">✔</span>${x}</li>`).join("")}</ul></div>
    <div class="card"><h4 class="amb">What broke — and how it was handled</h4><ul>${broke.map((x) => `<li><span class="wrn">▲</span>${x}</li>`).join("")}</ul>
      <div style="margin-top:12px;font-size:13px;line-height:1.6" class="mut">Both were <b class="amb">known risks with pre-written fallbacks</b>. "De-risked" = anticipated and contained, not "nothing went wrong."</div></div>
    <div class="card"><h4 class="vio">Deferred — by choice, not gaps</h4><ul>${defer.map((x) => `<li><span class="arrow">→</span>${x}</li>`).join("")}</ul></div>
  </div>
  <div class="card" style="margin-top:16px;border-color:#1f3a33;background:#0f1a18">
    <h4 class="grn">None of the 5 "strategic-problem" tripwires fired</h4>
    <div style="font-size:14px;line-height:1.6">Success criteria + the strategic-problem outcomes were defined <b>up front</b>, in writing, before any code. Docs quality was measured, not asserted: every "what should X be?" interruption during AI-led build was counted as a docs bug — target 0, acceptable ≤2.</div></div>`;
}

function renderLeader() {
  const rows = [
    [
      "Honest E2E &lt;10s; mocked path 214s + flaky",
      "Faster, trustworthy feedback; less time fighting the suite",
    ],
    [
      "One run → whole-app coverage, BFF proven exercised",
      "Coverage you can <i>believe</i> — measures the real system",
    ],
    [
      "Failures debuggable from CI artifacts, offline",
      "Re-run tax eliminated — diagnose without reproduction",
    ],
    ["Same suite, all 4 envs, config-only", "Portable — no per-environment test rewrite"],
    ["Gresham defended by CI, not code review", "Doesn't decay — the strategy enforces itself"],
    [
      "Strategy legible in the test + runbooks",
      "Onboarding: new dev writes a correct E2E in &lt;30 min",
    ],
  ];
  return `<div class="grid" style="grid-template-columns:1fr 1fr;align-items:start">
   <div class="card" style="border-color:#3a2330;background:#1a1117">
     <h4 class="red">The problem, in money terms</h4>
     <div style="font-size:14px;line-height:1.7">The suite is green and <b>partially lying</b>. The easy mocked test crowds out the honest one — Gresham. Cost: <b class="red">escaped defects</b> (passed because it tested mocks), a <b class="red">slowly rotting asset</b> (confidence decays, dashboard stays green), and a <b class="red">re-run tax</b> on every CI failure.</div>
   </div>
   <div class="card" style="border-color:#23323a;background:#11171a">
     <h4 class="amb">Honest risk register</h4>
     <div style="font-size:14px;line-height:1.7">Not a silver bullet. Two deps needed care — both contained with documented fallbacks. The real fix is ephemeral environments: a multi-quarter investment we are <b>not hiding</b>. The four disciplines are the low-cost bridge that ships <i>now</i>.</div>
   </div>
  </div>
  <div class="card" style="margin-top:16px">
   <h4 class="cy">Engineer-validated fact  →  business translation</h4>
   <table><thead><tr><th>What engineers just saw</th><th>What it means for the business</th></tr></thead>
   <tbody>${rows.map((r) => `<tr><td>${r[0]}</td><td class="cy">${r[1]}</td></tr>`).join("")}</tbody></table>
  </div>
  <div class="card" style="margin-top:14px;border-color:#1f3a33">
   <h4 class="grn">The ask — pick the one that fits the room</h4>
   <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;font-size:13.5px;line-height:1.55">
    <div><b class="cy">Eng leadership</b><br>Adopt the three-tier strategy on new work; enforcement is automated so it won't decay.</div>
    <div><b class="cy">Product / delivery</b><br>Buys faster, trustworthy release signal — fewer escaped defects, less firefighting.</div>
    <div><b class="cy">Budget holder</b><br>Fund the scoped production-migration follow-up; roadmap ephemeral envs as the long-term cure.</div>
   </div></div>`;
}

/* ============================ ENGINE ============================ */
let cur = 0;
const stage = document.querySelector("#stage")!;
const rail = document.querySelector("#rail")!;
const notesEl = document.querySelector("#notes")!;
const notesB = document.querySelector("#notes-b")!;

ACTS.forEach((a, i) => {
  const s = document.createElement("section");
  s.className = "act";
  s.id = "act" + i;
  s.innerHTML = `<div class="act-h">${a.kick} &nbsp;·&nbsp; <span class="mut">${a.aud}</span></div>
    <div class="act-t">${a.t}</div><div class="act-s">${a.s}</div>
    <div id="body${i}">${a.render()}</div>
    <div class="hint"><kbd>←</kbd> <kbd>→</kbd> move · <kbd>N</kbd> notes · <kbd>P</kbd> presenter · <kbd>T</kbd> timer · <kbd>0–5</kbd> jump</div>
    <div class="foot">testing-poc · ${i + 1}/${ACTS.length}</div>`;
  stage.append(s);
  const p = document.createElement("div");
  p.className = "pip";
  p.dataset["l"] = a.kick;
  p.addEventListener("click", () => {
    go(i);
  });
  rail.append(p);
});

function go(i: number) {
  cur = Math.max(0, Math.min(ACTS.length - 1, i));
  document.querySelectorAll(".act").forEach((e, k) => {
    e.classList.toggle("live", k === cur);
  });
  [...rail.children].forEach((p, k) => {
    p.classList.toggle("cur", k === cur);
    p.classList.toggle("done", k < cur);
  });
  document.querySelector("#actname")!.textContent = "— " + ACTS[cur]!.kick;
  renderNotes();
  wire();
  if (cur === 1)
    setTimeout(() => {
      // animate gresham bars
      const b1 = document.querySelector<HTMLElement>("#gb1"),
        b2 = document.querySelector<HTMLElement>("#gb2");
      if (b1) {
        b1.style.height = "100%";
        b2!.style.height = "3.7%";
      }
    }, 140);
}
function renderNotes() {
  notesB.innerHTML = ACTS[cur]!.notes.map((n) => {
    const cls = n[0] === "SAY" ? "sayit" : "";
    const tag = n[0] === "SAY" ? "🎤 SAY" : "👉 POINT AT";
    return `<p class="${cls}"><b class="${n[0] === "SAY" ? "vio" : "cy"}">${tag} &nbsp;</b>${n[1]}</p>`;
  }).join("");
  document.querySelector("#notes-h")!.textContent = "Speaker notes — " + ACTS[cur]!.kick;
}

/* per-act interactivity */
function wire() {
  if (cur === 2) {
    const sel = (t: keyof typeof TIERS) => {
      document.querySelector("#tierbox")!.innerHTML = `<h4 class="cy">${TIERS[t].nm}</h4>
       <div class="kv"><span class="k">Scope</span><span>${TIERS[t].scope}</span></div>
       <div class="kv"><span class="k">Lives in</span><span class="mono cy">${TIERS[t].glob}</span></div>
       <div class="kv"><span class="k">Tool</span><span>${TIERS[t].tool}</span></div>
       <div style="margin-top:10px;font-size:13.5px;line-height:1.6">${TIERS[t].body}</div>`;
      document.querySelectorAll<HTMLElement>(".tier").forEach((x) => {
        x.classList.toggle("sel", x.dataset["t"] === t);
      });
    };
    document.querySelectorAll<HTMLElement>(".tier").forEach((el) => {
      el.addEventListener("click", () => {
        const t = el.dataset["t"];
        if (t === "t1" || t === "t2" || t === "t3") sel(t);
      });
    });
    sel("t3");
    document.querySelectorAll<HTMLElement>(".tab").forEach((tb) => {
      tb.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach((x) => {
          x.classList.toggle("on", x === tb);
        });
        document.querySelectorAll(".sub").forEach((su) => {
          su.classList.toggle("on", su.id === "s-" + tb.dataset["sub"]);
        });
      });
    });
  }
  if (cur === 3) {
    const show = (i: number) => {
      document.querySelector("#pbox")!.innerHTML = phaseBox(i);
      document.querySelectorAll(".step").forEach((s, k) => {
        s.classList.toggle("on", k === i);
      });
    };
    document.querySelectorAll<HTMLElement>(".step").forEach((s, k) => {
      s.addEventListener("click", () => {
        show(k);
      });
    });
    show(0);
  }
}

/* presenter mode */
let pres = false;
function setPres(v: boolean) {
  pres = v;
  document.querySelector("#bpres")!.classList.toggle("on", v);
  document.querySelector("#bnotes")!.classList.toggle("on", v);
  notesEl.classList.toggle("show", v);
}
document.querySelector("#bpres")!.addEventListener("click", () => {
  setPres(!pres);
});
document.querySelector("#bnotes")!.addEventListener("click", () => {
  notesEl.classList.toggle("show");
});

/* timer */
let t0: number | null = null,
  acc = 0,
  tk: ReturnType<typeof setInterval> | undefined;
const clk = document.querySelector("#clock")!;
function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}
function tick() {
  clk.textContent = fmt(acc + (t0 ? Date.now() - t0 : 0));
}
function tToggle() {
  if (t0) {
    acc += Date.now() - t0;
    t0 = null;
    clk.classList.remove("run");
    clearInterval(tk);
  } else {
    t0 = Date.now();
    clk.classList.add("run");
    tk = setInterval(tick, 500);
  }
}
clk.addEventListener("click", tToggle);
clk.addEventListener("dblclick", () => {
  t0 = null;
  acc = 0;
  clearInterval(tk);
  clk.classList.remove("run");
  tick();
});

/* keyboard */
window.addEventListener("keydown", (e: KeyboardEvent) => {
  const k = e.key.toLowerCase();
  if (apxEl.classList.contains("show")) {
    // appendix open: only A / Esc respond
    if (e.key === "Escape" || k === "a") {
      e.preventDefault();
      closeAppendix();
    }
    return;
  }
  if (k === "a") {
    e.preventDefault();
    openAppendix();
    return;
  }
  if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
    e.preventDefault();
    go(cur + 1);
  } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
    e.preventDefault();
    go(cur - 1);
  } else if (k === "n") {
    notesEl.classList.toggle("show");
  } else if (k === "p") {
    setPres(!pres);
  } else if (k === "t") {
    tToggle();
  } else if (k === "r") {
    t0 = null;
    acc = 0;
    clearInterval(tk);
    clk.classList.remove("run");
    tick();
  } else if (k === "f") {
    document.documentElement.requestFullscreen?.().catch(console.error);
  } else if (/^[0-9]$/u.test(e.key)) {
    go(+e.key);
  }
});

/* ============================ ACT 2 POSTER (harvested: philosophy) ============================ */
(function buildPoster() {
  const NS = "http://www.w3.org/2000/svg";
  const bandsG = document.querySelector("#ph-bands");
  if (!bandsG) return;
  const pillsG = document.querySelector("#ph-pills")!,
    shieldsG = document.querySelector("#ph-shields")!,
    wallG = document.querySelector("#ph-wall")!;
  // trapezoid cascade — width encodes default-weight/fidelity; colors remapped to the house palette
  const BANDS = [
    {
      c: "--amb",
      t: "JOURNEY SCOPE",
      s: "Cypress · real browser, real services, real DB, real Keycloak",
      g: "cypress/e2e/*.cy.ts",
      x0: 430,
      x1: 880,
      y: 110,
      h: 118,
    },
    {
      c: "--cy",
      t: "COMPONENT SCOPE",
      s: "Storybook 10 play() — Vitest Browser Mode, real browser",
      g: "src/**/*.stories.tsx",
      x0: 470,
      x1: 840,
      y: 248,
      h: 118,
    },
    {
      c: "--vio",
      t: "BELOW-COMPONENT",
      s: "Vitest + React Testing Library · jsdom · fastest",
      g: "src/**/*.test.ts(x)",
      x0: 510,
      x1: 800,
      y: 386,
      h: 118,
    },
  ];
  BANDS.forEach((b) => {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "band");
    const taper = 14,
      cx = (b.x0 + b.x1) / 2;
    const d = `M${b.x0},${b.y} L${b.x1},${b.y} L${b.x1 - taper},${b.y + b.h} L${b.x0 + taper},${b.y + b.h} Z`;
    g.innerHTML = `<path d="${d}" fill="var(${b.c})"/>
      <text class="bttl" x="${cx}" y="${b.y + 38}" text-anchor="middle">${b.t}</text>
      <text class="bsub" x="${cx}" y="${b.y + 62}" text-anchor="middle">${b.s}</text>
      <text class="bglob" x="${cx}" y="${b.y + 90}" text-anchor="middle">${b.g}</text>`;
    bandsG.append(g);
  });
  const PILLS = [
    { y: 140, t: "User-facing flow?", q: "→ Journey (Cypress)" },
    { y: 278, t: "Component in isolation?", q: "→ Component (Storybook play())" },
    { y: 416, t: "Below-component logic?", q: "→ Vitest (jsdom)" },
  ];
  PILLS.forEach((p) => {
    const g = document.createElementNS(NS, "g");
    g.innerHTML = `<rect x="60" y="${p.y}" width="300" height="62" rx="11" fill="#1c2230" stroke="#2a3142"/>
      <text class="ptxt" x="78" y="${p.y + 27}">${p.t}</text>
      <text class="pq" x="78" y="${p.y + 47}">${p.q}</text>
      <path d="M360,${p.y + 31} L408,${p.y + 31}" stroke="#8b93a7" stroke-width="2" fill="none" marker-end="url(#ph-am)"/>`;
    pillsG.append(g);
  });
  {
    const t = document.createElementNS(NS, "text");
    t.setAttribute("x", "210");
    t.setAttribute("y", "536");
    t.setAttribute("text-anchor", "middle");
    t.setAttribute("class", "pq");
    t.textContent = "the file you create mechanically constrains the tier";
    pillsG.append(t);
  }
  const DISC = [
    {
      n: 1,
      t: "Reference records read-only",
      d: "Anchors are immutable by contract. Tests never mutate them.",
    },
    {
      n: 2,
      t: "Per-run unique names",
      d: "e2e-disposable-{runId}. Defeats UNIQUE constraints; no collisions across runs.",
    },
    {
      n: 3,
      t: "Scoped-by-unique-ID asserts",
      d: "Assert on the exact id/content you created — immune to residue.",
    },
    {
      n: 4,
      t: "Membership-style on aggregates",
      d: '"Acme present in table", never "count == 2". Absorbs other devs\' data.',
    },
  ];
  DISC.forEach((s, i) => {
    const y = 110 + i * 108,
      x = 905,
      w = 340,
      h = 92;
    const g = document.createElementNS(NS, "g");
    g.innerHTML = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="rgba(6,214,160,.10)" stroke="var(--grn)" stroke-width="1.4"/>
      <circle cx="${x + 28}" cy="${y + 30}" r="15" fill="var(--grn)"/>
      <text class="snum" x="${x + 28}" y="${y + 35}" text-anchor="middle">${s.n}</text>
      <text class="stt" x="${x + 54}" y="${y + 34}">${s.t}</text>
      <foreignObject x="${x + 18}" y="${y + 44}" width="${w - 32}" height="${h - 50}"><div xmlns="http://www.w3.org/1999/xhtml" style="font:11px/1.4 sans-serif;color:#c9d1d9">${s.d}</div></foreignObject>`;
    shieldsG.append(g);
  });
  const BRICKS = [
    {
      t: "No mocked-Cypress tier",
      s: "There is no folder where a fully-mocked E2E can hide. ADR-0006.",
    },
    {
      t: "ESLint @justification rule",
      s: "cy.intercept without a ≥20-char structured reason → CI lint fails (blocking).",
    },
    {
      t: "PR honesty checklist",
      s: "Template forces 'are these @justifications honest?' on every reviewer.",
    },
  ];
  BRICKS.forEach((b, i) => {
    const w = 372,
      gap = 14,
      x = 60 + i * (w + gap),
      y = 586,
      h = 92;
    const g = document.createElementNS(NS, "g");
    g.innerHTML = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="rgba(239,71,111,.10)" stroke="var(--red)" stroke-width="1.5"/>
      <text class="brickt" x="${x + 18}" y="${y + 30}">🧱 ${b.t}</text>
      <foreignObject x="${x + 18}" y="${y + 40}" width="${w - 34}" height="${h - 46}"><div xmlns="http://www.w3.org/1999/xhtml" style="font:11px/1.4 sans-serif;color:#8b93a7">${b.s}</div></foreignObject>`;
    wallG.append(g);
  });
})();

/* ============================ APPENDIX: PHASE DAG (harvested: phases) ============================ */
const apxEl = document.querySelector("#appendix")!;
function openAppendix() {
  apxEl.classList.add("show");
  document.querySelector("#bapx")!.classList.add("on");
}
function closeAppendix() {
  apxEl.classList.remove("show");
  document.querySelector("#bapx")!.classList.remove("on");
}
window.closeAppendix = closeAppendix;
document.querySelector("#bapx")!.addEventListener("click", () => {
  if (apxEl.classList.contains("show")) closeAppendix();
  else openAppendix();
});
(function buildAppendix() {
  const NS = "http://www.w3.org/2000/svg";
  const nodesG = document.querySelector("#apx-nodes");
  if (!nodesG) return;
  const edgesG = document.querySelector("#apx-edges")!;
  const PH: Record<
    "p0" | "p1" | "p2" | "p3" | "p4" | "p5" | "p6",
    {
      n: string;
      x: number;
      y: number;
      c: string;
      title: string;
      goal: string;
      deliv: string[];
      adr: string[];
      prove: string[];
    }
  > = {
    p0: {
      n: "0",
      x: 90,
      y: 330,
      c: "#3fb950",
      title: "Stand up the stack",
      goal: "A clickable, login-able stack runs locally via one command.",
      deliv: [
        "docker-compose: MSSQL 2022, Keycloak, service (Backend API), BFF, Vite frontend",
        "Spring Boot + Spring GraphQL schema — Member/User/Note + addNote / editNote / createMember mutations",
        "Flyway V001__seed_reference_records.sql (T-SQL MERGE, idempotent)",
        "keycloak/realm-export.json — poc realm, pinned sub UUIDs, aud backend-api + bff",
        "Makefile (up/down/logs) · docs/reference-records.{yaml,md}",
      ],
      adr: [],
      prove: ["— none yet: this is the canvas —"],
    },
    p1: {
      n: "1",
      x: 380,
      y: 190,
      c: "#f0883e",
      title: "Tracer-bullet E2E",
      goal: "ONE Cypress spec proves ADRs 0001/0002/0003/0004/0006/0013 at once.",
      deliv: [
        "cy.loginAs() — cy.session + Keycloak ROPC",
        "view-member-and-add-note.cy.ts — the tracer bullet",
        "env-aware reference-records.ts wrapper",
        "cypress-visual-regression baseline (containerized)",
        "one command on the host, one in a container for visual runs",
      ],
      adr: ["0001", "0002", "0003", "0004", "0006", "0013"],
      prove: [
        "cy.session ROPC < 10s, deterministic ×10",
        "Four disciplines exercised on non-append-friendly ops",
        "BFF hit via Welcome header (coverage path for P3)",
      ],
    },
    p2: {
      n: "2",
      x: 380,
      y: 480,
      c: "#f0883e",
      title: "Three-tier-by-scope demo",
      goal: "One test at each scope; Storybook story = catalog + play() + visual baseline.",
      deliv: [
        "Vitest + RTL below-component test (jsdom)",
        "Storybook 10 catalog: two representative components (+ play())",
        "Shared MSW request handlers",
        "toMatchScreenshot visual baselines (__screenshots__/)",
        "Legacy mocked-Cypress → Storybook play() 5× speedup demo",
      ],
      adr: ["0001", "0005", "0006", "0011"],
      prove: [
        "File shape mechanically constrains the tier",
        "Storybook play() runs in real browser",
        "Visual baselines git-tracked",
      ],
    },
    p3: {
      n: "3",
      x: 690,
      y: 120,
      c: "#f0883e",
      title: "Coverage from one E2E run",
      goal: "One Cypress run → frontend + BFF + backend coverage, per-service + unified.",
      deliv: [
        "vite-plugin-istanbul (frontend)",
        "JaCoCo agents on both Java services (JAVA_TOOL_OPTIONS)",
        "Testcontainers MSSQLServerContainer for service tests",
        "JaCoCo→LCOV conversion + genhtml → one unified report",
        "one command to build it, one to merge it",
      ],
      adr: ["0008", "0013"],
      prove: [
        "3 coverage outputs from 1 Cypress run",
        "BFF coverage non-zero (dual-fan-out is real)",
        "Unified HTML renders offline",
      ],
    },
    p4: {
      n: "4",
      x: 690,
      y: 330,
      c: "#f0883e",
      title: "CI debug artifacts",
      goal: "A simulated CI failure is fully diagnosable offline.",
      deliv: [
        "a self-hosted trace player, built from the app itself",
        "cypress-mochawesome-reporter + cypress-terminal-report",
        "cypress-failed-log (secondary) · @cypress/grep@^6",
        "Canonical artifacts → cypress-results/ (separate from coverage/)",
        "Intentional-fail spec + documented .github workflow",
      ],
      adr: ["0007"],
      prove: [
        "5 artifact types from one failing test",
        "≥80% of failures diagnosable with no local re-run",
        "Player time-travels offline",
      ],
    },
    p5: {
      n: "5",
      x: 980,
      y: 235,
      c: "#f0883e",
      title: "Docs · workflow · enforcement",
      goal: "A new dev writes a new E2E test in < 30 min; visual coverage is enforced.",
      deliv: [
        "journey-coverage.md finalized",
        "ESLint @justification rule on cy.intercept (blocking)",
        "check-storybook-visual-coverage.sh CI gate",
        "PR template (honesty check + journey + baseline)",
        "AI-DevX metric: count docs-gap interruptions (target 0)",
      ],
      adr: ["0006", "0009", "0011"],
      prove: [
        "New dev writes E2E test < 30 min",
        "CI fails on story missing toMatchScreenshot",
        "≤2 docs-gap interruptions",
      ],
    },
    p6: {
      n: "6",
      x: 690,
      y: 560,
      c: "#8b949e",
      title: "Optional polish",
      goal: "Two validated extensions. NOT required for PoC success.",
      deliv: [
        "6a — self-hosted SonarQube ingesting the 3 coverage outputs",
        "6b — file a maintainer-confirmation issue upstream",
      ],
      adr: [],
      prove: ["— polish, not strategy validation —"],
    },
  };
  const EDGES: [keyof typeof PH, keyof typeof PH, number][] = [
    ["p0", "p1", 1],
    ["p0", "p2", 0],
    ["p1", "p3", 1],
    ["p1", "p4", 1],
    ["p2", "p5", 0],
    ["p3", "p5", 1],
    ["p4", "p5", 1],
  ];
  const NW = 212,
    NH = 118;
  const center = (id: keyof typeof PH): [number, number] => {
    const p = PH[id];
    return [p.x + NW / 2, p.y + NH / 2];
  };
  EDGES.forEach(([a, b, crit]) => {
    const [, y1] = center(a),
      [, y2] = center(b);
    const sx = PH[a].x + NW,
      sy = y1,
      ex = PH[b].x,
      ey = y2,
      mx = (sx + ex) / 2;
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", `M${sx},${sy} C${mx},${sy} ${mx},${ey} ${ex},${ey}`);
    path.setAttribute("class", "edge" + (crit ? " crit" : ""));
    path.setAttribute("marker-end", crit ? "url(#apx-ahc)" : "url(#apx-ah)");
    edgesG.append(path);
  });
  const dinner = document.querySelector("#apx-dinner")!;
  const drawer = document.querySelector("#apx-drawer")!;
  function select(id: string, p: (typeof PH)[keyof typeof PH]) {
    document.querySelectorAll<SVGGElement>("#apx-nodes .node").forEach((n) => {
      n.classList.toggle("sel", n.dataset["id"] === id);
    });
    dinner.innerHTML = `<button class="dclose" onclick="apxCloseDrawer()">×</button>
      <div class="dnum" style="background:${p.c}">${p.n}</div>
      <div class="dtitle">Phase ${p.n} — ${p.title}</div>
      <p class="dgoal">${p.goal}</p>
      <div class="sec">Deliverables</div>
      <ul>${p.deliv.map((d) => `<li>${d}</li>`).join("")}</ul>
      <div class="sec">ADRs proven</div>
      <div class="chips">${p.adr.length > 0 ? p.adr.map((a) => `<span class="chip">ADR-${a}</span>`).join("") : '<span style="color:#8b949e;font-size:12px">none</span>'}</div>
      <div class="sec">What this phase proves</div>
      <div class="chips">${p.prove.map((x) => `<span class="chip prove">${x}</span>`).join("")}</div>`;
    drawer.classList.add("open");
  }
  window.apxCloseDrawer = function () {
    drawer.classList.remove("open");
    document.querySelectorAll("#apx-nodes .node").forEach((n) => n.classList.remove("sel"));
  };
  Object.entries(PH).forEach(([id, p]) => {
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "node");
    g.setAttribute("transform", `translate(${p.x},${p.y})`);
    g.dataset["id"] = id;
    const optional = id === "p6";
    g.innerHTML = `<rect class="box" width="${NW}" height="${NH}" rx="13" fill="#1c2230" stroke="${p.c}" stroke-width="1.6" ${optional ? 'stroke-dasharray="6 5"' : ""}/>
      <circle cx="30" cy="30" r="16" fill="${p.c}"/>
      <text class="nbadge" x="30" y="35" text-anchor="middle">${p.n}</text>
      <text class="ntitle" x="56" y="35">${p.title}</text>
      <foreignObject x="18" y="48" width="${NW - 32}" height="${NH - 58}"><div xmlns="http://www.w3.org/1999/xhtml" style="font:11px/1.35 -apple-system,sans-serif;color:#8b949e">${p.goal}</div></foreignObject>`;
    g.addEventListener("click", () => {
      select(id, p);
    });
    nodesG.append(g);
  });
  select("p1", PH.p1);
})();

go(0);
