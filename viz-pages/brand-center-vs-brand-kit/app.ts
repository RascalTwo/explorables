import { $, $$, esc, labelBox, side, connect, arrowMarkers, saveHash, loadHash } from "@viz/kit";
import type { Box } from "@viz/kit";
import {
  SOURCES,
  ZONES,
  ROWS,
  PERSONAS,
  USE_CASES,
  FLOW_NODES,
  FLOW_EDGES,
  COMPARE,
  CHANGES,
  type SourceKey,
  type Zone,
  type Support,
  type NodeKind,
  type UseCase,
} from "./content.js";

interface State {
  tab: string;
  sel: string;
  persona: string;
  node: string;
}
const state: State = { tab: "map", sel: "bk-deck", persona: "all", node: "", ...loadHash<State>() };

const ZONE_COLOR: Record<Zone, string> = {
  bc: "var(--z-bc)",
  both: "var(--z-both)",
  bk: "var(--z-bk)",
};
const KIND_COLOR: Record<NodeKind, string> = {
  bc: "var(--z-bc)",
  oal: "var(--z-both)",
  dam: "var(--muted)",
  bk: "var(--z-bk)",
  out: "var(--border)",
};
const TIER = {
  1: ["good", "primary"],
  2: ["warn", "secondary"],
  3: ["danger", "single report"],
} as const;
const SUPPORT_LABEL: Record<Support, string> = {
  strong: "works well today",
  partial: "works, with caveats",
  weak: "thin or unconfirmed",
};

// Source numbering is shared by the detail panels and the footer.
const SRC_KEYS = Object.keys(SOURCES).filter((k): k is SourceKey => k in SOURCES);
const srcNum = (k: SourceKey): number => SRC_KEYS.indexOf(k) + 1;

function srcList(keys: SourceKey[]): string {
  return (
    `<ul class="src">` +
    keys
      .map((k) => {
        const s = SOURCES[k];
        const [cls, word] = TIER[s.tier];
        const name = s.url
          ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`
          : esc(s.label);
        return `<li><span class="pill ${cls} tier">${word}</span> [${srcNum(k)}] ${name}</li>`;
      })
      .join("") +
    `</ul>`
  );
}

// Glyph: filled = strong, half = partial, ring = weak.
function glyph(cx: number, cy: number, s: Support, color: string): string {
  const r = 7;
  const ring = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="2"/>`;
  if (s === "strong") return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/>`;
  if (s === "partial")
    return ring + `<path d="M${cx},${cy - r} A${r},${r} 0 0 0 ${cx},${cy + r} Z" fill="${color}"/>`;
  return ring;
}

const zoneName = (z: Zone): string => ZONES.find((x) => x.id === z)?.label ?? z;

// ── Tabs ──
function showTab(tab: string): void {
  state.tab = tab;
  for (const b of $$<HTMLButtonElement>(".tabs button"))
    b.setAttribute("aria-selected", String(b.dataset["tab"] === tab));
  for (const s of $$("section[role=tabpanel]")) s.hidden = s.id !== `tab-${tab}`;
  saveHash(state);
}
for (const b of $$<HTMLButtonElement>(".tabs button"))
  b.addEventListener("click", () => showTab(b.dataset["tab"] ?? "map"));

// ── Use-case map ──
const W = 1000;
const GUTTER = 150;
const ZW = (W - GUTTER - 10) / 3;
const PILL_H = 30;
const PILL_GAP = 8;
const HEAD_H = 52;

function zoneX(z: Zone): number {
  return GUTTER + ZONES.findIndex((x) => x.id === z) * ZW;
}

function renderMap(): void {
  const svg = $<SVGSVGElement>("#map")!;
  let y = HEAD_H + 8;
  const rowsOut: string[] = [];
  const pills: string[] = [];
  for (const [ri, row] of ROWS.entries()) {
    const inRow = USE_CASES.filter((u) => u.row === row.id);
    const maxN = Math.max(1, ...ZONES.map((z) => inRow.filter((u) => u.zone === z.id).length));
    const h = maxN * (PILL_H + PILL_GAP) + 14;
    if (ri % 2 === 0)
      rowsOut.push(
        `<rect x="0" y="${y}" width="${W}" height="${h}" fill="var(--panel-2)" opacity="0.35"/>`,
      );
    rowsOut.push(
      `<g class="rowlab">${labelBox({ x: 0, y, w: GUTTER - 12, h }, esc(row.label))}</g>`,
    );
    const rowY = y;
    for (const z of ZONES) {
      inRow
        .filter((u) => u.zone === z.id)
        .forEach((u, i) => {
          const box: Box = {
            x: zoneX(z.id) + 10,
            y: rowY + 7 + i * (PILL_H + PILL_GAP),
            w: ZW - 20,
            h: PILL_H,
          };
          pills.push(pill(u, box));
        });
    }
    y += h;
  }
  const H = y + 6;
  const heads = ZONES.map((z) => {
    const x = zoneX(z.id);
    return (
      `<rect x="${x + 2}" y="0" width="${ZW - 4}" height="${H}" rx="10" fill="${ZONE_COLOR[z.id]}" opacity="0.07"/>` +
      `<rect x="${x + 2}" y="0" width="${ZW - 4}" height="4" rx="2" fill="${ZONE_COLOR[z.id]}"/>` +
      `<g class="zonehead" data-viz-id="zone-${z.id}" data-label="${esc(z.label)} column">` +
      labelBox(
        { x: x + 6, y: 8, w: ZW - 12, h: HEAD_H - 8 },
        `<span style="color:${ZONE_COLOR[z.id]}">${esc(z.label)}</span><small>${esc(z.sub)}</small>`,
        "stack",
      ) +
      `</g>`
    );
  }).join("");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.innerHTML = heads + rowsOut.join("") + pills.join("");
  for (const g of $$<SVGGElement>(".pillmark", svg)) {
    g.addEventListener("click", () => select(g.dataset["id"] ?? ""));
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        select(g.dataset["id"] ?? "");
      }
    });
  }
  applyMapState();
}

function pill(u: UseCase, b: Box): string {
  const c = ZONE_COLOR[u.zone];
  return (
    `<g class="pillmark" tabindex="0" role="button" data-id="${u.id}" data-viz-id="uc-${u.id}" ` +
    `data-label="${esc(u.short)} (${esc(zoneName(u.zone))}, ${SUPPORT_LABEL[u.support]})">` +
    `<rect class="bg" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${b.h / 2}" stroke="${c}"/>` +
    glyph(b.x + 16, b.y + b.h / 2, u.support, c) +
    labelBox({ x: b.x + 28, y: b.y, w: b.w - 34, h: b.h }, esc(u.short)) +
    `</g>`
  );
}

function select(id: string): void {
  state.sel = id;
  saveHash(state);
  applyMapState();
}

function applyMapState(): void {
  for (const g of $$<SVGGElement>("#map .pillmark")) {
    const u = USE_CASES.find((x) => x.id === g.dataset["id"]);
    g.classList.toggle("sel", g.dataset["id"] === state.sel);
    g.classList.toggle(
      "dim",
      state.persona !== "all" && !!u && !u.personas.some((p) => p === state.persona),
    );
  }
  for (const b of $$<HTMLButtonElement>("#personas button"))
    b.setAttribute("aria-pressed", String(b.dataset["p"] === state.persona));
  const u = USE_CASES.find((x) => x.id === state.sel) ?? USE_CASES[0];
  if (!u) return;
  const c = ZONE_COLOR[u.zone];
  const who = u.personas.map((p) => PERSONAS.find((x) => x.id === p)?.label ?? p).join(" · ");
  $("#map-detail")!.innerHTML =
    `<div class="zone-tag" style="color:${c}">${esc(zoneName(u.zone))}</div>` +
    `<h3>${esc(u.title)}</h3>` +
    `<div class="meta"><span class="pill">${SUPPORT_LABEL[u.support]}</span><span class="pill">${esc(who)}</span></div>` +
    `<p>${esc(u.what)}</p>` +
    (u.gotcha ? `<p class="gotcha"><b>Watch out:</b> ${esc(u.gotcha)}</p>` : "") +
    srcList(u.src) +
    `<p class="hint">Click any pill on the map. Tab + Enter works too.</p>`;
}

function renderPersonas(): void {
  const el = $("#personas")!;
  const all = [{ id: "all", label: "Everyone" }, ...PERSONAS];
  el.insertAdjacentHTML(
    "beforeend",
    all
      .map(
        (p) =>
          `<button data-p="${p.id}" data-viz-id="persona-${p.id}" data-label="Filter: ${esc(p.label)}">${esc(p.label)}</button>`,
      )
      .join(""),
  );
  for (const b of $$<HTMLButtonElement>("#personas button"))
    b.addEventListener("click", () => {
      state.persona = b.dataset["p"] ?? "all";
      saveHash(state);
      applyMapState();
    });
  $("#map-legend")!.innerHTML =
    ZONES.map(
      (z) =>
        `<span class="legend-item"><span class="swatch" style="background:${ZONE_COLOR[z.id]}"></span>${esc(z.label)}</span>`,
    ).join("") +
    (["strong", "partial", "weak"] as Support[])
      .map(
        (s) =>
          `<span class="legend-item"><svg width="18" height="18" viewBox="0 0 18 18">${glyph(9, 9, s, "var(--text)")}</svg>${SUPPORT_LABEL[s]}</span>`,
      )
      .join("") +
    `<span class="legend-item hint">column = which product serves it · row = where it shows up</span>`;
}

// ── Asset flow ──
const COL_X = [20, 385, 735] as const;
const COL_W = [220, 240, 245] as const;
const OUT_H = 50;
const OUT_STEP = 64;
const TOP = 46;

function flowLayout(): Map<string, Box> {
  const boxes = new Map<string, Box>();
  const outs = FLOW_NODES.filter((n) => n.col === 2);
  for (const [i, n] of outs.entries())
    boxes.set(n.id, { x: COL_X[2], y: TOP + i * OUT_STEP, w: COL_W[2], h: OUT_H });
  // Sources and the kit sit level with the consumers they feed.
  const anchor = (ids: string[], h: number, col: 0 | 1): Box => {
    const ys = ids.map((id) => {
      const b = boxes.get(id)!;
      return b.y + b.h / 2;
    });
    const cy = ys.reduce((a, v) => a + v, 0) / ys.length;
    return { x: COL_X[col], y: cy - h / 2, w: COL_W[col], h };
  };
  boxes.set("bc", anchor(["o-sites", "o-viva"], 64, 0));
  boxes.set("oal", anchor(["o-pptweb", "o-new"], 64, 0));
  boxes.set("bk", anchor(["o-ppt", "o-review", "o-create", "o-word"], 92, 1));
  boxes.set("dam", anchor(["o-create", "o-word"], 64, 0));
  return boxes;
}

function curve(a: Box, b: Box): string {
  if (a.x === b.x) return connect(a, b);
  const p = side(a, "right");
  const q = side(b, "left");
  const dx = (q.x - p.x) * 0.5;
  return `M${p.x},${p.y} C${p.x + dx},${p.y} ${q.x - dx},${q.y} ${q.x},${q.y}`;
}

function renderFlow(): void {
  const svg = $<SVGSVGElement>("#flow")!;
  const boxes = flowLayout();
  const H = TOP + FLOW_NODES.filter((n) => n.col === 2).length * OUT_STEP + 4;
  const markers: Record<string, string> = {
    "ah-bc": "var(--z-bc)",
    "ah-both": "var(--z-both)",
    "ah-dam": "var(--muted)",
    "ah-bk": "var(--z-bk)",
  };
  const kindOf = (id: string): NodeKind => FLOW_NODES.find((n) => n.id === id)?.kind ?? "out";
  const markerFor: Record<NodeKind, string> = {
    bc: "ah-bc",
    oal: "ah-both",
    dam: "ah-dam",
    bk: "ah-bk",
    out: "ah-dam",
  };
  const heads = (["Where it's stored", "Copilot's brand store", "Where it shows up"] as const)
    .map(
      (t, i) =>
        `<text x="${COL_X[i] ?? 0}" y="22" fill="var(--faint)" font-size="12" letter-spacing=".05em">${t.toUpperCase()}</text>`,
    )
    .join("");
  const edges = FLOW_EDGES.map((e, i) => {
    const a = boxes.get(e.from)!;
    const b = boxes.get(e.to)!;
    const k = kindOf(e.from);
    const d = curve(a, b);
    const ma = side(a, a.x === b.x ? "bottom" : "right");
    const mb = side(b, a.x === b.x ? "top" : "left");
    const mx = (ma.x + mb.x) / 2;
    const my = (ma.y + mb.y) / 2;
    return (
      `<path class="edge${e.firm ? "" : " soft"}" data-i="${i}" d="${d}" stroke="${KIND_COLOR[k]}" marker-end="url(#${markerFor[k]})" ` +
      `data-viz-id="edge-${e.from}-${e.to}" data-label="${esc(e.from)} → ${esc(e.to)}: ${esc(e.label)}"/>` +
      `<text class="edgelab" data-i="${i}" x="${a.x === b.x ? mx + 8 : mx}" y="${my - 5}" text-anchor="${a.x === b.x ? "start" : "middle"}">${esc(e.label)}</text>`
    );
  }).join("");
  const nodes = FLOW_NODES.map((n) => {
    const b = boxes.get(n.id)!;
    return (
      `<g class="flownode" tabindex="0" role="button" data-id="${n.id}" data-viz-id="node-${n.id}" data-label="${esc(n.title)}">` +
      `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="9" stroke="${KIND_COLOR[n.kind]}"/>` +
      labelBox(b, `${esc(n.title)}<small>${esc(n.sub)}</small>`, "stack") +
      `</g>`
    );
  }).join("");
  svg.setAttribute("viewBox", `0 0 1000 ${H}`);
  svg.innerHTML = `<defs>${arrowMarkers(markers)}</defs>` + heads + edges + nodes;
  for (const g of $$<SVGGElement>(".flownode", svg)) {
    const pick = (): void => {
      state.node = state.node === g.dataset["id"] ? "" : (g.dataset["id"] ?? "");
      saveHash(state);
      applyFlowState();
    };
    g.addEventListener("click", pick);
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        pick();
      }
    });
  }
  $("#flow-legend")!.innerHTML =
    `<span class="legend-item"><span class="swatch line" style="background:var(--z-bc)"></span>from Brand Center</span>` +
    `<span class="legend-item"><span class="swatch line" style="background:var(--z-both)"></span>from the Org Asset Library</span>` +
    `<span class="legend-item"><span class="swatch line" style="background:var(--z-bk)"></span>from a Brand Kit</span>` +
    `<span class="legend-item"><svg width="30" height="8"><line x1="0" y1="4" x2="30" y2="4" stroke="var(--text)" stroke-width="2" stroke-dasharray="6 5"/></svg>partial or only reported</span>` +
    `<span class="legend-item hint">click a box to trace its paths</span>`;
  applyFlowState();
}

function applyFlowState(): void {
  const id = state.node;
  const linked = new Set<number>();
  const near = new Set<string>([id]);
  FLOW_EDGES.forEach((e, i) => {
    if (e.from === id || e.to === id) {
      linked.add(i);
      near.add(e.from);
      near.add(e.to);
    }
  });
  for (const g of $$<SVGGElement>("#flow .flownode")) {
    g.classList.toggle("sel", g.dataset["id"] === id);
    g.classList.toggle("dim", !!id && !near.has(g.dataset["id"] ?? ""));
  }
  for (const el of $$<SVGElement>("#flow .edge"))
    el.classList.toggle("dim", !!id && !linked.has(Number(el.dataset["i"])));
  for (const el of $$<SVGElement>("#flow .edgelab"))
    el.classList.toggle("on", linked.has(Number(el.dataset["i"])));
  const n = FLOW_NODES.find((x) => x.id === id);
  const det = $("#flow-detail")!;
  if (!n) {
    det.innerHTML =
      `<h3>Two stores, one shared basement</h3>` +
      `<p>Brand Center feeds the SharePoint look. A Brand Kit feeds Copilot. The <b style="color:var(--z-both)">Organization Asset Library</b> sits under both: it stores Brand Center's assets, and a kit can link to its images and templates instead of copying them.</p>` +
      `<p>Exactly one documented path crosses from Brand Center into Copilot: the Excel brand skill.</p>` +
      `<p class="hint">Click any box to trace what it feeds and what feeds it.</p>`;
    return;
  }
  const ins = FLOW_EDGES.filter((e) => e.to === id);
  const outs = FLOW_EDGES.filter((e) => e.from === id);
  const name = (x: string): string => esc(FLOW_NODES.find((f) => f.id === x)?.title ?? x);
  det.innerHTML =
    `<div class="zone-tag" style="color:${KIND_COLOR[n.kind]}">${n.col === 2 ? "Where it shows up" : "Store"}</div>` +
    `<h3>${esc(n.title)}</h3><p>${esc(n.detail)}</p>` +
    (ins.length > 0
      ? `<p><b>Fed by:</b> ${ins.map((e) => `${name(e.from)} <span class="hint">(${esc(e.label)})</span>`).join(", ")}</p>`
      : "") +
    (outs.length > 0
      ? `<p><b>Feeds:</b> ${outs.map((e) => `${name(e.to)} <span class="hint">(${esc(e.label)})</span>`).join(", ")}</p>`
      : "") +
    srcList(n.src);
}

// ── Side by side + timeline ──
function renderCompare(): void {
  $("#cmp")!.innerHTML =
    `<thead><tr><th></th><th class="bc">SharePoint Brand Center</th><th class="bk">Copilot Brand Kit</th></tr></thead><tbody>` +
    COMPARE.map(
      (r, i) =>
        `<tr data-viz-id="cmp-${i}" data-label="${esc(r.aspect)}"><td>${esc(r.aspect)}</td><td>${esc(r.bc)}</td><td>${esc(r.bk)}</td></tr>`,
    ).join("") +
    `</tbody>`;

  const svg = $<SVGSVGElement>("#timeline")!;
  const t0 = Date.parse("2026-06-01");
  const t1 = Date.parse("2026-10-31");
  const X0 = 40;
  const X1 = 960;
  const AX = 120;
  const x = (d: string): number => X0 + ((Date.parse(d) - t0) / (t1 - t0)) * (X1 - X0);
  const months = ["2026-06-01", "2026-07-01", "2026-08-01", "2026-09-01", "2026-10-01"];
  const ticks = months
    .map(
      (m) =>
        `<line x1="${x(m)}" y1="${AX - 5}" x2="${x(m)}" y2="${AX + 5}" stroke="var(--border)"/><text x="${x(m)}" y="${AX + 22}" fill="var(--faint)" font-size="12" text-anchor="middle">${new Date(m + "T12:00:00Z").toLocaleString("en", { month: "short" })}</text>`,
    )
    .join("");
  const tierColor = { 1: "var(--good)", 2: "var(--warn)", 3: "var(--danger)" } as const;
  const marks = CHANGES.map((c, i) => {
    const cx = x(c.date);
    const up = i % 2 === 0;
    const ly = up ? 8 : AX + 36;
    const s = SOURCES[c.src];
    const bx = Math.min(Math.max(cx - 115, 0), 1000 - 230);
    return (
      `<g data-viz-id="change-${i}" data-label="${esc(c.date)}: ${esc(c.label)}">` +
      `<line x1="${cx}" y1="${up ? ly + 70 : AX}" x2="${cx}" y2="${up ? AX : ly}" stroke="var(--border)"/>` +
      `<circle cx="${cx}" cy="${AX}" r="7" fill="${tierColor[s.tier]}"/>` +
      labelBox(
        { x: bx, y: ly, w: 230, h: 70 },
        `<span style="font-size:11.5px;color:var(--muted)">${esc(c.date)} · [${srcNum(c.src)}]</span><span style="font-size:12.5px">${esc(c.label)}</span>`,
        "stack",
      ) +
      `</g>`
    );
  }).join("");
  svg.setAttribute("viewBox", "0 0 1000 236");
  svg.innerHTML =
    `<line x1="${X0}" y1="${AX}" x2="${X1}" y2="${AX}" stroke="var(--muted)"/>` + ticks + marks;
}

function renderSources(): void {
  $("#sources")!.innerHTML = SRC_KEYS.map((k) => {
    const s = SOURCES[k];
    const [cls, word] = TIER[s.tier];
    const name = s.url
      ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`
      : esc(s.label);
    return `<li><span class="pill ${cls} tier">${word}</span> ${name}</li>`;
  }).join("");
}

renderPersonas();
renderMap();
renderFlow();
renderCompare();
renderSources();
showTab(state.tab);
