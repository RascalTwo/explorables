// gitlab-var-passthrough — CONTENT ONLY. The experience lives in /_kit/exchange.js.
//
// What is being PROVEN here: that a variable defined in one GitLab project's
// pipeline survives the hop into a *different* project's pipeline, and what it
// can legally be used for once it lands.
//
// Lanes are PHASES, not places — they answer "when does this happen?", which is
// the crux: `rules:` works because the value exists at pipeline-CREATION time,
// while `variables:` expansion happens later, at job runtime.
//
// Every value quoted on this page came out of a real run on gitlab.com:
//   upstream   pipeline 2871870841  (Rascal_Two/gl-var-passthrough-upstream)
//   downstream pipeline 2871871780  triggered   -> success
//   downstream pipeline 2871870715  push (ctrl) -> failed, by design

import type { Exchange } from "@viz/kit/exchange.js";

const yaml = (t: string): string => `<div class="yml">${t}</div>`;

// Precedence ladder. Position IS the encoding: higher row = wins. The two rows
// that decide this whole exchange are #3 (what the trigger produces) and #8
// (what the downstream .gitlab-ci.yml can offer against it).
const LADDER: [number, string, string][] = [
  [1, "Pipeline execution policies", ""],
  [2, "Manual job variables", ""],
  [3, "Pipeline variables", "trigger lands HERE"],
  [4, "Project variables", ""],
  [5, "Group variables", ""],
  [6, "Instance variables", ""],
  [7, "Dotenv report variables", ""],
  [8, ".gitlab-ci.yml variables", "downstream YAML"],
  [9, "Deployment variables", ""],
  [10, "Predefined variables", ""],
];

const ladder = (hot: number[] = []): string =>
  `<div class="lad">` +
  LADDER.map(([n, t, tag]) => {
    const cls = [
      "lad-row",
      hot.includes(n) ? "hot" : "",
      n === 3 ? "win" : "",
      n === 8 ? "lose" : "",
    ]
      .filter(Boolean)
      .join(" ");
    return (
      `<div class="${cls}" data-viz-id="rank-${n}" data-label="precedence rank ${n}: ${t}">` +
      `<span class="n">${n}</span><span class="t">${t}</span>` +
      (tag ? `<span class="tag">${tag}</span>` : "") +
      `</div>`
    );
  }).join("") +
  `</div>` +
  `<div class="ladkey">Lower number wins. <b>#3 over #8</b> is the entire reason the downstream
     project cannot accidentally override what upstream sent it.</div>`;

const content: Exchange = {
  title: "A variable crossing two GitLab projects",
  subtitle:
    "upstream pipeline → trigger → downstream pipeline · every value below came out of a real run",
  stage: { w: 1780, h: 1650 },
  stepMs: 3000,
  autoscroll: true,
  theme: { accent: "#fc6d26" },

  lanes: [
    { id: 1, y: 130, h: 290, tag: "Once per upstream run", name: "Upstream maps the variable" },
    {
      id: 2,
      y: 450,
      h: 330,
      tag: "At pipeline creation",
      name: "GitLab merges, then evaluates rules",
    },
    { id: 3, y: 810, h: 470, tag: "At job runtime", name: "The runner expands it — four forms" },
    { id: 4, y: 1310, h: 290, tag: "Control", name: "Same YAML, no trigger" },
  ],

  nodes: {
    // ---- lane 1 : upstream ------------------------------------------------
    upglobal: {
      x: 60,
      y: 215,
      w: 300,
      h: 120,
      lane: 1,
      cls: "actor",
      name: "UPSTREAM_SOURCE_VAR",
      role: "ordinary global in upstream YAML",
      tag: "upstream",
    },
    trigjob: {
      x: 470,
      y: 205,
      w: 320,
      h: 140,
      lane: 1,
      name: "trigger-downstream",
      role: "renames it on the way out",
      tag: "job",
    },
    bridge: {
      x: 900,
      y: 225,
      w: 320,
      h: 100,
      lane: 1,
      cls: "edge",
      name: "the bridge",
      role: "trigger: project: + strategy: depend",
    },

    // ---- lane 2 : pipeline creation ---------------------------------------
    pipevars: {
      x: 60,
      y: 545,
      w: 300,
      h: 140,
      lane: 2,
      cls: "store",
      name: "pipeline variables",
      role: "precedence rank 3",
    },
    merge: {
      x: 470,
      y: 545,
      w: 320,
      h: 140,
      lane: 2,
      name: "variable merge",
      role: "vs downstream .gitlab-ci.yml (rank 8)",
    },
    rulesgate: {
      x: 900,
      y: 555,
      w: 320,
      h: 120,
      lane: 2,
      cls: "actor",
      name: "rules: if:",
      role: "job exists, or never gets created",
    },

    // ---- lane 3 : job runtime ---------------------------------------------
    dsjob: {
      x: 60,
      y: 975,
      w: 300,
      h: 160,
      lane: 3,
      cls: "actor",
      name: "prove",
      role: "downstream job, alpine:3.20",
      tag: "runner",
    },
    fglobal: {
      x: 470,
      y: 915,
      w: 320,
      h: 120,
      lane: 3,
      name: "global variables:",
      role: "DOWNSTREAM_GLOBAL_VAR",
    },
    fnested: {
      x: 900,
      y: 915,
      w: 320,
      h: 120,
      lane: 3,
      name: "nested + literals",
      role: "prefix-${VAR}-suffix",
    },
    fjob: {
      x: 470,
      y: 1075,
      w: 320,
      h: 120,
      lane: 3,
      name: "job variables:",
      role: "DOWNSTREAM_JOB_VAR",
    },
    fcollide: {
      x: 900,
      y: 1075,
      w: 320,
      h: 120,
      lane: 3,
      cls: "edge",
      name: "name collision",
      role: "COLLIDE_VAR declared on both sides",
    },

    // ---- lane 4 : the control ---------------------------------------------
    pushevt: {
      x: 60,
      y: 1395,
      w: 300,
      h: 120,
      lane: 4,
      cls: "actor",
      name: "git push",
      role: "source=push, no upstream",
    },
    nullvars: {
      x: 470,
      y: 1395,
      w: 320,
      h: 120,
      lane: 4,
      cls: "store",
      name: "no pipeline variables",
      role: "nothing at rank 3",
    },
    falsified: {
      x: 900,
      y: 1395,
      w: 320,
      h: 120,
      lane: 4,
      cls: "edge",
      name: "FALSIFIED",
      role: "assertions fire, job exits 1",
    },
  },

  wires: [
    ["upglobal", "trigjob"],
    ["trigjob", "bridge"],
    ["upglobal", "pipevars", { hand: 1, cls: "carry" }],
    ["pipevars", "merge"],
    ["merge", "rulesgate"],
    ["pipevars", "dsjob", { hand: 1, cls: "carry" }],
    ["dsjob", "fglobal"],
    ["dsjob", "fjob"],
    ["fglobal", "fnested"],
    ["fjob", "fcollide"],
    ["pushevt", "nullvars"],
    ["nullvars", "falsified"],
  ],

  panels: [
    {
      id: "p-ladder",
      x: 1310,
      y: 130,
      w: 410,
      title: "Variable precedence — position is the encoding",
    },
    { id: "p-code", x: 1310, y: 560, w: 410, title: "The YAML actually running", bodyCls: "mono" },
    {
      id: "p-log",
      x: 1310,
      y: 940,
      w: 410,
      title: "Real job log, copied verbatim",
      bodyCls: "mono",
    },
    { id: "p-verdict", x: 1310, y: 1330, w: 410, title: "Verdict" },
  ],

  steps: [
    {
      p: 1,
      t: "Upstream declares a perfectly ordinary global variable. Nothing about it is marked for export.",
      from: "upglobal",
      to: "trigjob",
      pkt: "hello-from-…",
      set: {
        "p-ladder": ladder(),
        "p-code": yaml(`<span class="c"># upstream/.gitlab-ci.yml</span>
<span class="k">variables:</span>
  <span class="mid">UPSTREAM_SOURCE_VAR</span>: <span class="s">"hello-from-upstream-pipeline"</span>`),
      },
    },

    {
      p: 1,
      t: "The trigger job renames it on the way out. This mapping is the only place the two projects agree on a name.",
      from: "trigjob",
      to: "bridge",
      pkt: "DOWNSTREAM_TARGET_VAR",
      set: {
        "p-code": yaml(`<span class="c"># upstream/.gitlab-ci.yml</span>
<span class="k">trigger-downstream:</span>
  <span class="k">variables:</span>
    <span class="mid">DOWNSTREAM_TARGET_VAR</span>: <span class="s">"$UPSTREAM_SOURCE_VAR-$CI_PIPELINE_IID"</span>
    COLLIDE_VAR: <span class="s">"UPSTREAM-VALUE"</span>
  <span class="k">trigger:</span>
    project: <span class="s">Rascal_Two/gl-var-passthrough-downstream</span>
    branch: <span class="s">main</span>
    strategy: <span class="s">depend</span>   <span class="c"># mirror the result back</span>`),
      },
    },

    {
      p: 1,
      t: "The bridge creates a pipeline in the OTHER project, and the value re-materialises inside it.",
      from: "upglobal",
      to: "pipevars",
      pkt: "crosses projects",
      ret: 1,
      lit: ["bridge", "pipevars"],
    },

    {
      p: 2,
      t: "It lands as a PIPELINE variable — rank 3. That single fact is why the rest of this works.",
      from: "pipevars",
      to: "merge",
      pkt: "rank 3",
      set: { "p-ladder": ladder([3]) },
    },

    {
      p: 2,
      t: "Merged against the downstream YAML, which can only ever offer rank 8. Upstream wins every collision it enters.",
      from: "merge",
      to: "rulesgate",
      pkt: "3 beats 8",
      set: { "p-ladder": ladder([3, 8]) },
    },

    {
      p: 2,
      t: "rules: is evaluated HERE, at creation time — so a job can be conditionally created on a value from another project.",
      from: "pipevars",
      to: "dsjob",
      pkt: "create jobs",
      ret: 1,
      lit: ["rulesgate", "dsjob"],
      set: {
        "p-code": yaml(`<span class="c"># downstream/.gitlab-ci.yml</span>
<span class="k">rules-gate:</span>
  <span class="k">rules:</span>
    - if: <span class="s">'$DOWNSTREAM_TARGET_VAR =~ /^hello-from-upstream-pipeline-/'</span>
<span class="c"># triggered run  -> job created  ✅</span>
<span class="c"># control run    -> job absent   ✅</span>`),
      },
    },

    {
      p: 3,
      t: "CLAIM 1 — a global variables: entry in the downstream YAML expands from the injected value.",
      from: "dsjob",
      to: "fglobal",
      pkt: "global",
      set: {
        "p-code": yaml(`<span class="c"># downstream/.gitlab-ci.yml</span>
<span class="k">variables:</span>
  DOWNSTREAM_GLOBAL_VAR: <span class="s">"$<span class="mid">DOWNSTREAM_TARGET_VAR</span>"</span>
  DOWNSTREAM_DECORATED:  <span class="s">"prefix-\${<span class="mid">DOWNSTREAM_TARGET_VAR</span>}-suffix"</span>
  COLLIDE_VAR:           <span class="s">"DOWNSTREAM-LOCAL-DEFAULT"</span>`),
        "p-log": `<div class="logsrc">pipeline 2871871780 · triggered · <b class="ok">success</b></div>\n<div class="log ok">raw trigger var  : [hello-from-upstream-pipeline-1]</div>
<div class="log ok">global assignment: [hello-from-upstream-pipeline-1]</div>`,
      },
    },

    {
      p: 3,
      t: "CLAIM 2 — a job-level variables: entry expands the same way.",
      from: "dsjob",
      to: "fjob",
      pkt: "job-level",
      set: {
        "p-log": `<div class="logsrc">pipeline 2871871780 · triggered · <b class="ok">success</b></div>\n<div class="log ok">raw trigger var  : [hello-from-upstream-pipeline-1]</div>
<div class="log ok">global assignment: [hello-from-upstream-pipeline-1]</div>
<div class="log ok">job assignment   : [hello-from-upstream-pipeline-1]</div>`,
      },
    },

    {
      p: 3,
      t: "CLAIM 3 — nested expansion works mixed with literal text, not just as a bare passthrough.",
      from: "fglobal",
      to: "fnested",
      pkt: "prefix-…-suffix",
      set: {
        "p-log": `<div class="logsrc">pipeline 2871871780 · triggered · <b class="ok">success</b></div>\n<div class="log ok">raw trigger var  : [hello-from-upstream-pipeline-1]</div>
<div class="log ok">global assignment: [hello-from-upstream-pipeline-1]</div>
<div class="log ok">job assignment   : [hello-from-upstream-pipeline-1]</div>
<div class="log ok">decorated        : [prefix-hello-from-upstream-pipeline-1-suffix]</div>`,
      },
    },

    {
      p: 3,
      t: "CLAIM 4 — COLLIDE_VAR is declared in BOTH projects. The downstream default loses, exactly as rank 3 over rank 8 predicts.",
      from: "fjob",
      to: "fcollide",
      pkt: "upstream wins",
      set: {
        "p-ladder": ladder([3, 8]),
        "p-log": `<div class="logsrc">pipeline 2871871780 · triggered · <b class="ok">success</b></div>\n<div class="log ok">raw trigger var  : [hello-from-upstream-pipeline-1]</div>
<div class="log ok">global assignment: [hello-from-upstream-pipeline-1]</div>
<div class="log ok">job assignment   : [hello-from-upstream-pipeline-1]</div>
<div class="log ok">decorated        : [prefix-hello-from-upstream-pipeline-1-suffix]</div>
<div class="log ok">collision        : [UPSTREAM-VALUE]</div>
<div class="log win">ALL CLAIMS HELD</div>`,
      },
    },

    {
      p: 4,
      t: "CONTROL — push the identical downstream YAML with no upstream. Nothing occupies rank 3.",
      from: "pushevt",
      to: "nullvars",
      pkt: "source=push",
      set: { "p-ladder": ladder([8]) },
    },

    {
      p: 4,
      t: "Every value comes back empty and the assertions fire. The green run above was not a test that could not fail.",
      from: "nullvars",
      to: "falsified",
      pkt: "exit 1",
      set: {
        "p-log": `<div class="logsrc">pipeline 2871870715 · source=push · <b class="bad">failed</b></div>\n<div class="log bad">raw trigger var  : []</div>
<div class="log bad">global assignment: []</div>
<div class="log bad">job assignment   : []</div>
<div class="log bad">decorated        : [prefix--suffix]</div>
<div class="log bad">collision        : [DOWNSTREAM-LOCAL-DEFAULT]</div>
<div class="log lose">FALSIFIED: trigger var never arrived</div>`,
        "p-verdict": `<div class="note">
          <b>The pattern works.</b> A downstream project can assign a triggered-in variable to
          its own names — globally, per job, nested with literals — and can branch on it in
          <code>rules:</code>.
          <div class="v-row v-yes">✔ global &amp; job-level assignment expand</div>
          <div class="v-row v-yes">✔ nested expansion with literal text</div>
          <div class="v-row v-yes">✔ upstream wins every name collision</div>
          <div class="v-row v-yes">✔ visible to <code>rules:</code> at creation time</div>
          <div class="v-row v-no">✘ never pass <b>masked</b> variables this way — masking is not forwarded</div>
          <div class="v-row v-no">✘ a value built inside a script step needs a <b>dotenv</b> artifact</div>
          <div class="v-row v-no">✘ a variable may not reference <b>itself</b></div>
          <div class="dive">Proven on three throwaway gitlab.com projects
            (<code>gl-var-passthrough-{upstream,downstream,third}</code>), deleted after the run.
            Every value on this page is copied verbatim from those job logs.</div>
        </div>`,
      },
    },
  ],
};

// Make every step's `set` CUMULATIVE. The runtime applies only the current
// step's `set` and never replays earlier ones, so without this a reload or a
// shared link at step N renders an almost-empty page.
const seen: Record<string, string> = {};
for (const step of content.steps as { set?: Record<string, string> }[]) {
  Object.assign(seen, step.set);
  step.set = { ...seen };
}

export default content;
