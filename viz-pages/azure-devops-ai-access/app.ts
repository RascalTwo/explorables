// app.ts: wires the route matrix, connection diagram and step walkthrough to routes.ts.
import {
  $$,
  arrowMarkers,
  connect,
  esc,
  labelBox,
  loadHash,
  need,
  saveHash,
  stepper,
} from "@viz/kit";
import {
  APPS,
  type App,
  normalizeOrg,
  type Os,
  type OrgType,
  type Route,
  ROUTES,
  routeFor,
  stepsFor,
  type Who,
} from "./routes.js";

const ORG_TYPES: { id: OrgType; name: string }[] = [
  { id: "entra", name: "Connected to Microsoft Entra" },
  { id: "standalone", name: "Standalone Microsoft account" },
];
const WHO: Record<Who, { name: string; color: string }> = {
  you: { name: "Only you can do this", color: "var(--accent)" },
  ai: { name: "Your AI can do this if it can run commands", color: "var(--c5)" },
  admin: { name: "May need a tenant administrator", color: "var(--warn)" },
};

const hash = loadHash();
const isApp = (v: unknown): v is App => APPS.some((a) => a.id === v);
const state: { app: App; orgType: OrgType; os: Os; org: string } = {
  app: isApp(hash["app"]) ? hash["app"] : "claude-desktop",
  orgType: hash["orgType"] === "entra" ? "entra" : "standalone",
  os: hash["os"] === "windows" ? "windows" : "mac",
  org: normalizeOrg(typeof hash["org"] === "string" ? hash["org"] : ""),
};
const prompt = need("#prompt").textContent;
const route = (): Route => routeFor(state.app, state.orgType);
const steps = () => stepsFor(route(), state.app, state.os, state.org, prompt);
const persist = () => saveHash({ ...loadHash(), ...state });

function renderMatrix() {
  const head = `<div class="mx-corner"></div>${ORG_TYPES.map((o) => `<div class="mx-col">${o.name}</div>`).join("")}`;
  const rows = APPS.map((a) => {
    const note = "note" in a ? `<small>${a.note}</small>` : "";
    const cells = ORG_TYPES.map((o) => {
      const r = routeFor(a.id, o.id);
      const on = a.id === state.app && o.id === state.orgType;
      const label = `${a.name}, ${o.name}: ${ROUTES[r].name}`;
      return `<button class="mx-cell${on ? " on" : ""}" style="--route:${ROUTES[r].color}" data-app="${a.id}" data-org="${o.id}" data-viz-id="cell-${a.id}-${o.id}" data-label="${label}" aria-label="${label}" aria-pressed="${on}">${ROUTES[r].short}</button>`;
    }).join("");
    return `<div class="mx-row">${a.name}${note}</div>${cells}`;
  }).join("");
  need("#matrix").innerHTML = head + rows;
  need("#route-name").textContent = ROUTES[route()].name;
  need("#route-why").textContent = ROUTES[route()].why;
  need("#route-card").style.setProperty("--route", ROUTES[route()].color);
}

function renderMechanism() {
  const r = route();
  const local = r === "local";
  const boundary = local ? 590 : 330;
  const h = 210;
  const appNode = { x: 40, y: 85, w: 210, h: 76 };
  const server = local ? { x: 325, y: 85, w: 220, h: 76 } : { x: 385, y: 85, w: 220, h: 76 };
  const ado = { x: 680, y: 85, w: 200, h: 76 };
  const credential = local ? "Token, saved on your computer" : "Your browser sign-in";
  const box = (id: string, n: typeof ado, title: string, sub: string, color: string) =>
    `<g data-viz-id="${id}" data-label="${title}"><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="8" fill="var(--panel-2)" stroke="${color}" stroke-width="2"/>${labelBox(n, `<div><strong>${title}</strong><br><small>${sub}</small></div>`)}</g>`;
  need("#mechanism").innerHTML = `${arrowMarkers()}
    <rect x="10" y="10" width="${boundary - 20}" height="${h - 20}" rx="10" fill="none" stroke="var(--border)" stroke-dasharray="5 4" data-viz-id="zone-computer" data-label="Your computer"/>
    <rect x="${boundary}" y="10" width="${900 - boundary}" height="${h - 20}" rx="10" fill="var(--panel)" stroke="var(--border)" data-viz-id="zone-cloud" data-label="Microsoft's cloud"/>
    ${labelBox({ x: 22, y: 18, w: boundary - 44, h: 28 }, "Your computer", "zone")}
    ${labelBox({ x: boundary + 12, y: 18, w: 880 - boundary - 24, h: 28 }, "Microsoft's cloud", "zone")}
    <path d="${connect(appNode, server)}" stroke="var(--muted)" stroke-width="2" fill="none" marker-end="url(#ah)"/>
    <path d="${connect(server, ado)}" stroke="var(--accent)" stroke-width="2" fill="none" marker-end="url(#ah-accent)"/>
    ${box("node-app", appNode, "Your AI app", APPS.find((a) => a.id === state.app)?.name ?? "", "var(--muted)")}
    ${box("node-server", server, "Azure DevOps MCP server", local ? "Starts with your app" : "Hosted by Microsoft", ROUTES[r].color)}
    ${box("node-ado", ado, "Azure DevOps", "Your projects, tasks and code", "var(--accent)")}
    ${labelBox({ x: 40, y: 168, w: 620, h: 30 }, `<span class="cred">Proves it's you: ${credential}</span>`)}`;
}

function renderStrip(active: number) {
  const list = steps();
  const w = 200;
  const gap = 28;
  const nodes = list.map((_, i) => ({ x: 8 + i * (w + gap), y: 10, w, h: 72 }));
  const edges = nodes
    .slice(1)
    .map((n, i) => {
      const prev = nodes[i];
      return prev
        ? `<path d="${connect(prev, n)}" stroke="var(--border)" stroke-width="2" marker-end="url(#ah)"/>`
        : "";
    })
    .join("");
  const marks = list
    .map((s, i) => {
      const n = nodes[i];
      if (!n) return "";
      return `<g class="stage${i === active ? " on" : ""}" data-go="${i}" tabindex="0" role="button" data-viz-id="step-${i + 1}" data-label="Step ${i + 1}: ${s.title}">
        <rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="8" fill="${i === active ? "var(--panel-2)" : "var(--panel)"}" stroke="${WHO[s.who].color}" stroke-width="${i === active ? 3 : 1.5}"/>
        ${labelBox(n, `<div><small>Step ${i + 1}</small><br><strong>${s.title}</strong></div>`)}</g>`;
    })
    .join("");
  need("#strip").innerHTML = arrowMarkers() + edges + marks;
}

function renderDetail(active: number) {
  const s = steps()[active];
  if (!s) return;
  const code = s.code
    .map(
      (c) =>
        `<div class="code"><div class="code-head"><span>${esc(c.label)}</span><button data-copy>Copy</button></div><pre>${esc(c.text)}</pre></div>`,
    )
    .join("");
  need("#detail").innerHTML =
    `<h3>${active + 1}. ${s.title} <span class="who" style="--who:${WHO[s.who].color}">${WHO[s.who].name}</span></h3>${s.html}${code}`;
  need("#position").textContent = `${active + 1} / ${steps().length}`;
  need<HTMLButtonElement>("#prev").disabled = active === 0;
  need<HTMLButtonElement>("#next").disabled = active === steps().length - 1;
}

const nav = stepper({
  n: 4,
  target: need("#walkthrough"),
  onStep: (i) => {
    renderStrip(i);
    renderDetail(i);
  },
});

function renderOrgFields() {
  const org = state.org || "ORG";
  need("#org-check").textContent =
    `curl -s -o /dev/null -D - https://dev.azure.com/${org}/_apis/projects | grep -i x-vss-resourcetenant`;
  need("#org-warning").hidden = Boolean(state.org);
  for (const b of $$<HTMLButtonElement>("[data-os]"))
    b.setAttribute("aria-pressed", String(b.dataset["os"] === state.os));
}

function render() {
  renderMatrix();
  renderMechanism();
  renderStrip(nav.current);
  renderDetail(nav.current);
  renderOrgFields();
  persist();
}

function copyFrom(button: HTMLElement, text: string) {
  const was = button.textContent;
  const show = (label: string) => {
    button.textContent = label;
    setTimeout(() => {
      button.textContent = was;
    }, 1500);
  };
  navigator.clipboard.writeText(text).then(
    () => show("Copied"),
    () => show("Copy failed: select the text instead"),
  );
}

document.addEventListener("click", (e) => {
  const t = e.target;
  if (!(t instanceof Element)) return;
  const cell = t.closest<HTMLElement>(".mx-cell");
  if (cell) {
    const app = cell.dataset["app"];
    if (isApp(app)) state.app = app;
    state.orgType = cell.dataset["org"] === "entra" ? "entra" : "standalone";
    render();
    return;
  }
  const os = t.closest<HTMLElement>("[data-os]")?.dataset["os"];
  if (os) {
    state.os = os === "windows" ? "windows" : "mac";
    render();
    return;
  }
  const stage = t.closest<HTMLElement>("[data-go]")?.dataset["go"];
  if (stage) {
    nav.go(Number(stage));
    return;
  }
  if (t.closest("[data-copy]") && t instanceof HTMLElement) {
    copyFrom(t, t.closest(".code")?.querySelector("pre")?.textContent ?? "");
    return;
  }
  const source = t.closest<HTMLElement>("[data-copy-from]");
  if (source?.dataset["copyFrom"]) copyFrom(source, need(source.dataset["copyFrom"]).textContent);
});
need("#prev").addEventListener("click", () => nav.prev());
need("#next").addEventListener("click", () => nav.next());
need<HTMLInputElement>("#org").value = state.org;
need<HTMLInputElement>("#org").addEventListener("input", (e) => {
  if (e.target instanceof HTMLInputElement) state.org = normalizeOrg(e.target.value);
  render();
});
need("#ai-sentence").textContent =
  `Read ${new URL("./assets/setup-prompt.md", location.href.split("#")[0]).href} and follow it to connect me to Azure DevOps.`;
render();
