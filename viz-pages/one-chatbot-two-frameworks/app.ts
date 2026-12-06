export {};

type Box = { x: number; y: number; w: number; h: number; rx?: number; shadow?: boolean };
type Pt = { x: number; y: number };
const SVG = "http://www.w3.org/2000/svg";
const svg = document.querySelector("#diagram")!;
const el = <K extends keyof SVGElementTagNameMap>(
  t: K,
  a: Record<string, string | number> = {},
): SVGElementTagNameMap[K] => {
  const n = document.createElementNS(SVG, t);
  for (const k in a) n.setAttribute(k, String(a[k]));
  return n;
};
const add = <T extends Node>(n: T, p: Element = svg): T => {
  p.append(n);
  return n;
};

const defs = add(el("defs"));
for (const [id, c] of [
  ["ink", "#92a89d"],
  ["in", "#5fc2a2"],
  ["out", "#e6a55c"],
  ["call", "#7f968b"],
] satisfies [string, string][]) {
  const m = el("marker", {
    id: `a-${id}`,
    viewBox: "0 0 10 10",
    refX: "8.5",
    refY: "5",
    markerWidth: "7",
    markerHeight: "7",
    orient: "auto-start-reverse",
  });
  m.append(el("path", { d: "M0,0 L10,5 L0,10 z", fill: c }));
  defs.append(m);
}
const filt = el("filter", { id: "soft", x: "-40%", y: "-40%", width: "180%", height: "180%" });
filt.innerHTML = `<feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#000" flood-opacity="0.45"/>`;
defs.append(filt);

const cy = (n: Box) => n.y + n.h / 2,
  cx = (n: Box) => n.x + n.w / 2;
const side = (n: Box, s: "l" | "r" | "t" | "b"): Pt =>
  ({
    l: { x: n.x, y: cy(n) },
    r: { x: n.x + n.w, y: cy(n) },
    t: { x: cx(n), y: n.y },
    b: { x: cx(n), y: n.y + n.h },
  })[s];
const curve = (p1: Pt, p2: Pt) => {
  const mx = (p1.x + p2.x) / 2;
  return `M${p1.x},${p1.y} C${mx},${p1.y} ${mx},${p2.y} ${p2.x},${p2.y}`;
};
function node(n: Box, cls: string, html?: string) {
  const g = add(el("g"));
  g.append(
    el("rect", {
      x: n.x,
      y: n.y,
      width: n.w,
      height: n.h,
      rx: n.rx ?? 13,
      class: cls,
      filter: n.shadow ? "url(#soft)" : "",
    }),
  );
  if (html !== undefined) {
    const fo = el("foreignObject", { x: n.x + 1, y: n.y, width: n.w - 2, height: n.h });
    const d = document.createElement("div");
    d.className = "fo";
    d.style.padding = "0 14px";
    d.innerHTML = html;
    fo.append(d);
    g.append(fo);
  }
  return g;
}
function foLabel(x: number, y: number, w: number, h: number, html: string, cls = "fo") {
  const fo = add(el("foreignObject", { x, y, width: w, height: h }));
  const d = document.createElement("div");
  d.className = cls;
  d.innerHTML = html;
  fo.append(d);
  return fo;
}

const src: Box = { x: 34, y: 196, w: 150, h: 78 };
const bundle: Box = { x: 222, y: 194, w: 196, h: 82, shadow: true };
const registry: Box = { x: 206, y: 314, w: 228, h: 84, shadow: true };
const hostR: Box = { x: 560, y: 36, w: 320, h: 300 };
const hostA: Box = { x: 920, y: 36, w: 320, h: 300 };
const backend: Box = { x: 760, y: 432, w: 300, h: 84, shadow: true };

node(
  src,
  "panelnode",
  `<div class="t">widget/ <span style="font-weight:500;color:var(--ink-soft)">source</span></div><div class="s">pure React UI + r2wc wrapper</div>`,
);
add(
  el("path", {
    d: curve(side(src, "r"), side(bundle, "l")),
    class: "arrow",
    "marker-end": "url(#a-ink)",
  }),
);
foLabel(
  (src.x + src.w + bundle.x) / 2 - 52,
  bundle.y - 30,
  116,
  22,
  `<span style="font-family:var(--mono);font-size:10px;color:var(--ink-soft);text-align:center;width:100%;display:block">Vite lib build</span>`,
);
node(
  bundle,
  "panelnode bundle",
  `<div class="t" style="color:#fff">ecommerce-chatbot.js</div><div class="s" style="color:#bcd2c8">self-registering ESM bundle<br>309 KB · bundles its own React</div>`,
);

// publish the bundle to a private npm registry
add(
  el("path", {
    d: curve(side(bundle, "b"), side(registry, "t")),
    class: "arrow",
    "marker-end": "url(#a-ink)",
  }),
);
foLabel(
  cx(bundle) + 10,
  (bundle.y + bundle.h + registry.y) / 2 - 11,
  96,
  22,
  `<span style="font-family:var(--mono);font-size:10px;color:var(--out);font-weight:600;display:block">npm&nbsp;publish</span>`,
  "",
);
node(
  registry,
  "panelnode bundle",
  `<div class="t" style="color:#fff">📦 @acme/ecommerce-chatbot</div><div class="s" style="color:#bcd2c8">private npm registry<br>(GitHub&nbsp;Packages / Azure&nbsp;Artifacts)</div>`,
);

// hosts npm-install the package from the registry
const dropR = add(
  el("path", {
    d: curve({ x: bundle.x + bundle.w, y: bundle.y + 42 }, { x: hostR.x, y: hostR.y + 150 }),
    class: "arrow",
    opacity: 0.8,
    "marker-end": "url(#a-ink)",
  }),
);
const dropA = add(
  el("path", {
    d: curve({ x: bundle.x + bundle.w, y: bundle.y + 18 }, { x: hostA.x, y: hostA.y + 150 }),
    class: "arrow",
    opacity: 0.8,
    "marker-end": "url(#a-ink)",
  }),
);
foLabel(
  440,
  148,
  122,
  32,
  `<span style="font-family:var(--mono);font-size:9.5px;color:var(--brand-2);font-weight:600;width:100%;text-align:center;display:block">npm install →<br>&lt;ecommerce-chatbot&gt;</span>`,
);

const channels: Record<string, SVGPathElement> = {};
function host(
  n: Box,
  name: string,
  badge: string,
  port: string,
  routerName: string,
  key: string,
  bx: number,
) {
  node(n, "panelnode host");
  foLabel(
    n.x + 16,
    n.y + 12,
    n.w - 32,
    30,
    `<div class="hostname"><span class="badge ${badge}">${badge === "react" ? "⚛" : "A"}</span>${name}<span class="port">${port}</span></div>`,
    "",
  );
  const sb = { x: n.x + 20, y: n.y + 54, w: n.w - 40, h: n.h - 108 };
  add(el("rect", { x: sb.x, y: sb.y, width: sb.w, height: sb.h, rx: 14, class: "shadowbox" }));
  add(
    el("text", { x: cx(sb), y: sb.y + 15, "text-anchor": "middle", class: "boundlab" }),
  ).textContent = "shadow DOM · open";
  const gx = sb.x + sb.w - 84,
    gy = sb.y + 38;
  add(el("rect", { x: gx, y: gy, width: 74, height: 50, rx: 9, class: "panelnode" }));
  add(el("rect", { x: gx + 10, y: gy + 11, width: 36, height: 8, rx: 4, class: "msg" }));
  add(el("rect", { x: gx + 26, y: gy + 25, width: 38, height: 8, rx: 4, class: "msg u" }));
  add(el("rect", { x: gx + 10, y: gy + 25, width: 12, height: 8, rx: 4, class: "msg" }));
  add(el("circle", { cx: gx + 60, cy: gy + 74, r: 14, class: "fab" }));
  add(
    el("text", { x: gx + 60, y: gy + 78, "text-anchor": "middle", "font-size": "12" }),
  ).textContent = "💬";

  const rowY: [number, number, number] = [sb.y + 48, sb.y + 82, sb.y + 116];
  const labelX = sb.x + 12,
    aStart = sb.x + 118,
    aEnd = gx - 2;
  const lab = (nm: string, dir: string, ry: number) =>
    foLabel(
      labelX,
      ry - 9,
      102,
      18,
      `<div style="font-family:var(--mono);font-size:10.5px;font-weight:700;color:var(--${dir})">${nm}</div>`,
      "",
    );
  lab("pageContext", "in", rowY[0]);
  lab("api-base", "in", rowY[1]);
  lab("citation-click", "out", rowY[2]);
  channels[key + ":pc"] = add(
    el("path", {
      d: `M${aStart},${rowY[0]} L${aEnd},${rowY[0]}`,
      class: "chan in",
      "data-knot": "pc",
      "data-viz-id": key + "-pc",
      "data-label": name + " pageContext",
      "marker-end": "url(#a-in)",
    }),
  );
  channels[key + ":ab"] = add(
    el("path", {
      d: `M${aStart},${rowY[1]} L${aEnd},${rowY[1]}`,
      class: "chan in",
      "data-knot": "ab",
      "data-viz-id": key + "-ab",
      "data-label": name + " api-base",
      "marker-end": "url(#a-in)",
    }),
  );

  const router: Box = { x: n.x + 20, y: n.y + n.h - 42, w: 150, h: 30 };
  // citation-click OUT: drop straight down on the right (crossing the shadow
  // boundary), then a short horizontal arrow INTO the router's right edge —
  // a clean perpendicular hit, not a flat skim along the top.
  channels[key + ":cc"] = add(
    el("path", {
      d: `M${gx},${gy + 50} L${gx},${router.y + router.h / 2} L${router.x + router.w},${router.y + router.h / 2}`,
      class: "chan out",
      "data-knot": "cc",
      "data-viz-id": key + "-cc",
      "data-label": name + " citation-click",
      "marker-end": "url(#a-out)",
    }),
  );
  // /chat CALL: drop straight down from the FAB to BELOW the host, then ease
  // into the backend top — stays clear of the router (which sits above).
  const fx = gx + 60;
  channels[key + ":call"] = add(
    el("path", {
      d: `M${fx},${gy + 88} L${fx},${backend.y - 44} C${fx},${backend.y - 16} ${bx},${backend.y - 22} ${bx},${backend.y}`,
      class: "chan call",
      "data-knot": "call",
      "data-viz-id": key + "-call",
      "data-label": name + " /chat call",
    }),
  );

  node(router, "routerpill", `<div class="t" style="font-size:11.5px">↪ ${routerName}</div>`);
}
host(hostR, "React storefront", "react", ":5175", "React Router", "R", 840);
host(hostA, "Angular storefront", "angular", ":5176", "Angular Router", "A", 980);

node(
  backend,
  "panelnode bundle",
  `<div class="t" style="color:#fff">Java backend</div><div class="s" style="color:#bcd2c8">POST &nbsp;\${apiBase}/chat &nbsp;→&nbsp; RAG answer + citations</div>`,
);

function setDim(on: boolean) {
  svg.querySelectorAll(".chan").forEach((c) => {
    c.classList.toggle("dim", on);
  });
}
function lightKnot(knot: string) {
  setDim(true);
  svg.querySelectorAll(`.chan[data-knot="${knot}"]`).forEach((c) => {
    c.classList.add("lit", "flow");
  });
}
function clearLight() {
  svg.querySelectorAll(".chan").forEach((c) => c.classList.remove("dim", "lit", "flow"));
}

async function packet(pathEl: SVGGeometryElement, color: string, dur = 900, delay = 0, r = 5) {
  await new Promise<void>((res) => {
    setTimeout(() => {
      const len = pathEl.getTotalLength();
      const dot = add(
        el("circle", {
          r,
          fill: color,
          stroke: "#0c1310",
          "stroke-width": "1.5",
          filter: "url(#soft)",
        }),
      );
      const halo = add(el("circle", { r: r + 4, fill: color, opacity: 0.25 }));
      const t0 = performance.now();
      (function step(t: number) {
        const k = Math.min(1, (t - t0) / dur);
        const p = pathEl.getPointAtLength(k * len);
        dot.setAttribute("cx", String(p.x));
        dot.setAttribute("cy", String(p.y));
        halo.setAttribute("cx", String(p.x));
        halo.setAttribute("cy", String(p.y));
        if (k < 1) requestAnimationFrame(step);
        else {
          dot.remove();
          halo.remove();
          res();
        }
      })(performance.now());
    }, delay);
  });
}
const C = { in: "#5fc2a2", out: "#e6a55c", call: "#7f968b" };

let busy = false;
function playFlow() {
  if (busy) return;
  busy = true;
  clearLight();
  Promise.all([seq("R"), seq("A")])
    .then(() => {
      busy = false;
    })
    .catch((err: unknown) => {
      console.error(err);
    });
}
async function seq(key: string) {
  await Promise.all([
    packet(channels[key + ":pc"]!, C.in, 820),
    packet(channels[key + ":ab"]!, C.in, 820, 140),
  ]);
  await packet(channels[key + ":call"]!, C.call, 860);
  await packet(channels[key + ":call"]!, "#5fc2a2", 860);
  await packet(channels[key + ":cc"]!, C.out, 1100);
}
async function dropBundle() {
  if (busy) return;
  busy = true;
  await Promise.all([packet(dropR, "#4aa183", 900, 0, 6), packet(dropA, "#4aa183", 900, 140, 6)]);
  [hostR, hostA].forEach((h) => {
    const r = add(
      el("rect", {
        x: h.x,
        y: h.y,
        width: h.w,
        height: h.h,
        rx: 13,
        fill: "none",
        stroke: "#4aa183",
        "stroke-width": "3",
        opacity: "0.9",
      }),
    );
    r.animate([{ opacity: 0.9 }, { opacity: 0 }], {
      duration: 700,
      easing: "ease-out",
    }).addEventListener("finish", () => {
      r.remove();
    });
  });
  busy = false;
}
const runDrop = () => {
  dropBundle().catch((err: unknown) => {
    console.error(err);
  });
};
document.querySelector("#play")!.addEventListener("click", playFlow);
document.querySelector("#drop")!.addEventListener("click", runDrop);

const KNOTS = [
  {
    k: "pc",
    dir: "property · IN",
    cls: "k-in",
    name: "pageContext",
    desc: "Page-awareness in. The host sets it as a DOM property; the bot knows what page you're on.",
    tag: "was a React context",
  },
  {
    k: "ab",
    dir: "attribute · IN",
    cls: "k-in",
    name: "api-base",
    desc: "Backend location. A string attribute (default /api); the widget calls ${apiBase}/chat.",
    tag: "was a relative fetch",
  },
  {
    k: "cc",
    dir: "event · OUT",
    cls: "k-out",
    name: "citation-click",
    desc: "Navigation out. A CustomEvent (bubbles + composed) crossing the shadow boundary; the host navigates with its OWN router.",
    tag: "was a react-router <Link>",
  },
];
const legend = document.querySelector("#legend")!;
KNOTS.forEach((k) => {
  const c = document.createElement("div");
  c.className = "knotcard " + k.cls;
  c.innerHTML = `<div class="dir">${k.dir}</div><div class="name">${k.name}</div><div class="desc">${k.desc}</div><span class="tag">${k.tag}</span>`;
  c.addEventListener("mouseenter", () => {
    c.classList.add("active");
    lightKnot(k.k);
  });
  c.addEventListener("mouseleave", () => {
    c.classList.remove("active");
    clearLight();
  });
  legend.append(c);
});

const CHECKS = [
  ["V0", "Store unchanged", "Decoupled in place on React 19 — original store behaves identically."],
  ["V1", "Bare-HTML embed", "Renders, styles (shadow CSS) & chats in a zero-framework page."],
  ["V2", "React 19 host", "Page-aware, citation → React Router SPA nav, conversation persists."],
  ["V3", "Angular 22 host", "Identical behaviour from the SAME bundle, Angular Router nav."],
  ["V4", "Side-by-side", "Visually identical in both panes — one shared widget source."],
  ["V5", "Builds pass", "widget + both storefronts compile & build clean."],
  ["✓", "Contract review", "CLEAN — nothing beyond the 3 knots crosses the boundary."],
];
const checks = document.querySelector("#checks")!;
CHECKS.forEach((c, i) => {
  const d = document.createElement("div");
  d.className = "check";
  d.style.animationDelay = i * 70 + "ms";
  d.innerHTML = `<div class="v"><span class="ok">✓</span>${c[0]}</div><div class="h">${c[1]}</div><div class="d">${c[2]}</div>`;
  checks.append(d);
});

setTimeout(runDrop, 500);
