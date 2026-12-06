import { arrowMarkers } from "@viz/kit";

const SVG = "http://www.w3.org/2000/svg";
const svg = document.querySelector("#poster")!;

type Attrs = Record<string, string | number>;
const el = (n: string, a: Attrs = {}, kids: Node | Node[] = []) => {
  const e = document.createElementNS(SVG, n);
  for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v));
  for (const c of ([] as Node[]).concat(kids)) e.append(c);
  return e;
};
const text = (x: number, y: number, s: string, cls = "", extra: Attrs = {}) =>
  el("text", { x, y, class: cls, ...extra }, [document.createTextNode(s)]);
const cap = (x: number, y: number, w: number, h: number, html: string) => {
  const fo = el("foreignObject", { x, y, width: w, height: h });
  const d = document.createElement("div");
  d.className = "cap";
  d.style.width = w + "px";
  d.innerHTML = html;
  fo.append(d);
  return fo;
};
const mk = (s: string, cls?: string) => {
  const t = el("tspan", cls ? { class: cls } : {});
  t.textContent = s;
  return t;
};

svg.append(arrowMarkers());

// ---- Header --------------------------------------------------------
const title = el("text", { x: 600, y: 44, "text-anchor": "middle", class: "t-title" });
title.append(mk("SimpleSpanProcessor", "simple"), mk("  vs  "), mk("BatchSpanProcessor", "batch"));
svg.append(title);
svg.append(
  text(
    600,
    72,
    "Where each span is exported decides whether a Phoenix outage reaches your users.",
    "t-sub",
    { "text-anchor": "middle" },
  ),
);

// Phoenix collector glyph
function phoenix(cx: number, cy: number) {
  const g = el("g", {});
  g.append(el("ellipse", { cx, cy: cy - 13, rx: 26, ry: 7, class: "phx" }));
  g.append(el("rect", { x: cx - 26, y: cy - 13, width: 52, height: 26, class: "phx" }));
  g.append(el("ellipse", { cx, cy: cy + 13, rx: 26, ry: 7, class: "phx" }));
  g.append(
    text(cx, cy + 3, "Phoenix", "lbl", { "text-anchor": "middle", style: "fill:var(--text)" }),
  );
  return g;
}

// ================= BAND 1 — the mechanism ==========================
svg.append(el("line", { x1: 600, y1: 100, x2: 600, y2: 300, class: "divider" }));

// ---------- LEFT: Simple ----------
{
  const x0 = 60;
  svg.append(text(x0, 128, "SimpleSpanProcessor", "col-h", { style: "fill:var(--danger)" }));
  svg.append(text(x0, 148, "exports each span inline — on the request thread", "col-tag"));
  svg.append(phoenix(500, 150));

  svg.append(text(x0, 192, "REQUEST THREAD", "lbl"));
  const by = 200,
    bh = 30,
    bx = x0;
  const seg: [string, number, string][] = [
    ["work", 56, "w"],
    ["POST", 38, "p"],
    ["work", 56, "w"],
    ["POST", 38, "p"],
    ["work", 56, "w"],
    ["POST", 38, "p"],
    ["work", 56, "w"],
    ["POST", 38, "p"],
  ];
  let cx = bx;
  seg.forEach(([, w, kind]) => {
    const fill = kind === "w" ? "var(--panel)" : "var(--danger)";
    svg.append(
      el("rect", { x: cx, y: by, width: w, height: bh, rx: 4, fill, stroke: "var(--line)" }),
    );
    if (kind === "p") {
      svg.append(text(cx + w / 2, by + bh / 2 + 4, "POST", "seg-txt", { "text-anchor": "middle" }));
    } else {
      svg.append(
        text(cx + w / 2, by + bh / 2 + 4, "span", "seg-txt-l", { "text-anchor": "middle" }),
      );
    }
    cx += w;
  });
  svg.append(
    el("path", {
      d: `M ${cx - 34} ${by} Q ${cx + 8} ${by - 30} 476 176`,
      stroke: "var(--danger)",
      "stroke-width": 1.6,
      fill: "none",
      "marker-end": "url(#ah-danger)",
    }),
  );
  svg.append(text(60, 174, "one blocking POST per span", "lbl", { style: "fill:var(--danger)" }));
  svg.append(
    el("line", {
      x1: bx,
      y1: by + bh + 8,
      x2: cx,
      y2: by + bh + 8,
      stroke: "var(--danger)",
      "stroke-width": 1.5,
    }),
  );
  svg.append(
    text((bx + cx) / 2, by + bh + 23, "the user waits for all of this", "lbl", {
      "text-anchor": "middle",
      style: "fill:var(--danger)",
    }),
  );

  svg.append(
    cap(
      x0,
      270,
      505,
      58,
      "Every span's <b>end</b> fires a blocking <b>POST /v1/traces</b>. The thread stops and waits for each export — Phoenix's health sits on the critical path.",
    ),
  );
}

// ---------- RIGHT: Batch ----------
{
  const x0 = 640;
  svg.append(text(x0, 128, "BatchSpanProcessor", "col-h", { style: "fill:var(--good)" }));
  svg.append(text(x0, 148, "buffers spans; a background thread exports in batches", "col-tag"));
  svg.append(phoenix(1092, 150));

  svg.append(text(x0, 192, "REQUEST THREAD", "lbl"));
  const by = 200,
    bh = 30;
  let cx = x0;
  [56, 56, 56, 56].forEach((w) => {
    svg.append(
      el("rect", {
        x: cx,
        y: by,
        width: w,
        height: bh,
        rx: 4,
        fill: "var(--panel)",
        stroke: "var(--line)",
      }),
    );
    svg.append(text(cx + w / 2, by + bh / 2 + 4, "span", "seg-txt-l", { "text-anchor": "middle" }));
    cx += w;
  });
  svg.append(
    el("rect", {
      x: cx + 6,
      y: by,
      width: 72,
      height: bh,
      rx: 4,
      fill: "var(--good)",
      opacity: 0.18,
      stroke: "var(--good)",
    }),
  );
  svg.append(
    text(cx + 6 + 36, by + bh / 2 + 4, "returns", "seg-txt-l", {
      "text-anchor": "middle",
      style: "fill:var(--good)",
    }),
  );
  svg.append(
    el("line", {
      x1: x0,
      y1: by + bh + 8,
      x2: cx + 84,
      y2: by + bh + 8,
      stroke: "var(--good)",
      "stroke-width": 1.5,
    }),
  );
  svg.append(
    text((x0 + cx + 84) / 2, by + bh + 23, "the user waits only for this", "lbl", {
      "text-anchor": "middle",
      style: "fill:var(--good)",
    }),
  );

  // one batched export, on a background thread, up to Phoenix — the mirror of Simple's many blocking POSTs
  const rmid = cx + 6 + 36;
  svg.append(
    el("path", {
      d: `M ${rmid} ${by} C ${rmid} 176, 980 172, 1058 168`,
      stroke: "var(--good)",
      "stroke-width": 1.6,
      fill: "none",
      "marker-end": "url(#ah-good)",
    }),
  );
  svg.append(text(x0, 174, "1 batched POST · off-thread", "lbl", { style: "fill:var(--good)" }));

  svg.append(
    cap(
      x0,
      270,
      472,
      58,
      "The request hands spans to a bounded <b>queue (2048)</b> and returns <b>immediately</b>. A background thread batches the exports — Phoenix being up or down never blocks the user.",
    ),
  );
}

// ================= BAND 2 — Phoenix DOWN payoff ====================
const y2 = 390;
svg.append(
  el("rect", {
    x: 40,
    y: y2 - 18,
    width: 1120,
    height: 122,
    rx: 10,
    fill: "var(--panel2)",
    stroke: "var(--line)",
  }),
);
svg.append(text(64, y2 + 2, "When Phoenix is down (the ALB returns 503)", "band-h"));

const bx = 290,
  bw = 600,
  maxS = 142.5,
  pps = bw / maxS;
const drawBar = (y: number, label: string, secs: number, color: string, note: string) => {
  svg.append(text(64, y + 15, label, "barlab", { style: `fill:${color}` }));
  const w = Math.max(secs * pps, 4);
  svg.append(el("rect", { x: bx, y, width: w, height: 20, rx: 4, fill: color }));
  svg.append(text(bx + w + 12, y + 15, note, "barlab", { style: `fill:${color}` }));
};
drawBar(y2 + 22, "Simple", 142.5, "var(--danger)", "142.5 s");
drawBar(y2 + 54, "Batch", 1.0, "var(--good)", "≈ 1 s");
svg.append(
  el("line", {
    x1: bx + 1.02 * pps,
    y1: y2 + 18,
    x2: bx + 1.02 * pps,
    y2: y2 + 76,
    stroke: "var(--muted)",
    "stroke-dasharray": "3 3",
    "stroke-width": 1,
  }),
);
svg.append(
  text(
    64,
    y2 + 92,
    "Dashed line = baseline (≈ 1.0 s, no tracing).  Simple blocks on export retries; Batch returns immediately and drops the spans.",
    "foot",
  ),
);

svg.append(
  el("rect", {
    x: 1000,
    y: y2 + 20,
    width: 124,
    height: 56,
    rx: 8,
    fill: "var(--danger)",
    opacity: 0.14,
    stroke: "var(--danger)",
  }),
);
svg.append(
  text(1062, y2 + 47, "120×", "big", {
    "text-anchor": "middle",
    style: "fill:var(--danger);font-size:26px",
  }),
);
svg.append(
  text(1062, y2 + 66, "slower", "lbl", { "text-anchor": "middle", style: "fill:var(--danger)" }),
);

// ================= BAND 3 — the fix ================================
const y3 = 540;
svg.append(text(64, y3, "The fix — one line, in all three traced services", "band-h"));
svg.append(
  el("rect", {
    x: 64,
    y: y3 + 12,
    width: 300,
    height: 30,
    rx: 6,
    fill: "#06210f",
    stroke: "var(--good)",
  }),
);
const code = el("text", { x: 80, y: y3 + 32, class: "code" });
const bt = el("tspan", { style: "fill:var(--good);font-weight:800" });
bt.textContent = "batch=True";
code.append(mk("register(… , "), bt, mk(")"));
svg.append(code);

svg.append(
  cap(
    392,
    y3 + 18,
    760,
    52,
    "<b style='color:#e8eefc'>Honest tradeoff:</b> with batch, spans are <b style='color:#e8eefc'>dropped</b> when Phoenix is down (telemetry degrades) instead of the request blocking — and a bounded queue can drop under sustained bursts. Availability first, observability second.",
  ),
);

svg.append(
  text(
    64,
    612,
    "Measured on arize-phoenix-otel 0.12.1 · OpenTelemetry 1.36.0 · Phoenix 12.3.0  —  an agent service, a RAG service and an evals job",
    "foot",
  ),
);
