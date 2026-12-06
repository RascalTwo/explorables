/** Replay tab: the article itself, masked until each word's guess has been made. */
import { esc, need, must } from "@viz/kit";
import { mountMinimap } from "./tab-replay-minimap.js";
import { fmtClock, pct } from "./model.js";
import type { Ctx, PH, TabFn } from "./ui.js";
import { markAttr, pcolor, who } from "./ui.js";

const ELEMENT: Record<string, string> = { h1: "h1", h2: "h2", h3: "h3", p: "p" };

let follow = true;

export const replay: TabFn = (el, c: Ctx) => {
  const { L } = c;
  const { game } = L;
  const N = game.guesses.length;
  const rec = game.timing.kind === "recorded";
  // First paint goes straight to the playhead's state. State lives in data-* attributes, never classes: the viz server's presence layer
  // watches every `class` change page-wide and builds a selector for each (~1.2 ms apiece), which froze the tab for ~10 s at 6,700 spans.
  const k0 = c.ph.k;
  const fin0 = c.ph.T >= game.timing.durationMs;
  const body = L.article.blocks
    .map((b) => {
      const tag = ELEMENT[b.tag] ?? "div";
      const inner = b.parts
        .map((p) => {
          if (typeof p === "string") return esc(p);
          const open = p.at <= k0 || fin0;
          const cls = `w${p.player !== undefined ? ` p${p.player}` : ""}`;
          return `<span class="${cls}" data-at="${p.at}"${open ? "" : " data-m"}${fin0 && p.at > N ? " data-fin" : ""}>${esc(p.text)}</span>`;
        })
        .join("");
      return `<${tag} class="blk ${b.tag}">${inner}</${tag}>`;
    })
    .join("");
  const playerCss = game.players.map((p) => `.w.p${p.id}{--pc:${pcolor(p.id)}}`).join("");
  el.innerHTML = `<style>${playerCss}</style><div class="replay">
    <section class="panel article-panel">
      <div class="sec-head"><h2>The article, revealed as it happened</h2><button id="follow" aria-pressed="${follow}">Follow reveals</button></div>
      <p class="cap">Grey blocks are words nobody has found yet. A revealed word is underlined in the colour of whoever found it; the current guess glows. Click a revealed word to jump to the guess that found it. At the end of the game (the solve) every remaining word opens, dimmed if no guess ever matched it. The strip on the right is the whole article to scale, one tick per word: coloured once found, bright for the current guess, grey while hidden; the blue box is what is on screen. Click, drag, wheel or use the arrow keys on it to scroll (that switches Follow off).</p>
      <div class="article-wrap">
        <div class="article-scroll" id="articleScroll" tabindex="0" aria-label="Replayed article">${body}</div>
        <div class="minimap" id="minimap" role="scrollbar" tabindex="0" aria-label="Whole-article map: click or drag to scroll" aria-controls="articleScroll" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" ${markAttr("article-minimap", "Whole-article reveal map")}>
          <canvas id="mapCanvas" aria-hidden="true"></canvas>
          <div class="map-window" id="mapWin" ${markAttr("article-map-window", "Part of the article now on screen")}></div>
        </div>
      </div>
    </section>
    <aside class="panel now">
      <h2>Now guessing</h2>
      <div class="nowword" id="nowWord">–</div>
      <div class="nowmeta" id="nowMeta"></div>
      <div class="meter" ${markAttr("open-meter", "Share of article open")}><i id="meterFill"></i></div>
      <div class="meterlab"><span id="meterL"></span><span id="meterR"></span></div>
      <div class="feed" id="feed"></div>
    </aside>
  </div>`;
  const scroller = need("#articleScroll", el);
  const byAt = new Map<number, HTMLElement[]>();
  for (const w of el.querySelectorAll<HTMLElement>(".w")) {
    const at = Number(w.dataset["at"]);
    (byAt.get(at) ?? must(byAt.set(at, []).get(at))).push(w);
  }
  const reveal = { shown: 0, solved: false };
  const set = (at: number, on: boolean) => {
    for (const w of byAt.get(at) ?? []) w.toggleAttribute("data-m", !on);
  };
  const feed = need("#feed", el);
  const q = (id: string) => need(id, el);
  const paintSide = (k: number, fin: boolean) => {
    const g = game.guesses[k - 1];
    q("#nowWord").textContent = g ? `“${g.w}”` : "–";
    q("#nowMeta").innerHTML = g
      ? `${esc(who(L, g.p))}<br>${g.h} hit${g.h === 1 ? "" : "s"} · <b>${L.newWords[k]}</b> new words${rec ? ` · ${fmtClock(must(L.t[k]))}` : ""}${L.classes[k - 1] === "near" ? `<br>near-miss: looks like “${esc(L.nearMiss.get(k) ?? "")}”` : ""}`
      : "Press play, or drag the scrubber.";
    // k is fractional while the scrubber glides, and no cumulative count sits between guesses: NaN, as it always was.
    const open = fin ? 1 : (L.cum[k] ?? Number.NaN) / L.denom;
    q("#meterFill").style.width = `${open * 100}%`;
    q("#meterL").textContent = `${pct(open, 1)} open`;
    q("#meterR").textContent = fin ? "solved" : `guess ${k} / ${N}`;
    feed.innerHTML = game.guesses
      .slice(Math.max(0, k - 12), k)
      .toReversed()
      .map(
        (f) =>
          `<div class="feed-row" data-seek="${f.n}"><span class="fe" style="color:${pcolor(f.p)}">${game.players.find((p) => p.id === f.p)?.emoji ?? ""}</span><span class="fw">${esc(f.w)}</span><span class="fh">${L.newWords[f.n] ? "+" + L.newWords[f.n] : f.h ? "·" : "×"}</span></div>`,
      )
      .join("");
  };
  const { queueMap } = mountMinimap(el, c, scroller, reveal, () => {
    if (follow) {
      follow = false;
      q("#follow").setAttribute("aria-pressed", "false");
    }
  });

  let cur: HTMLElement[] = [];
  const paint = (k: number, fin: boolean, scroll: boolean) => {
    if (k > reveal.shown) for (let a = reveal.shown + 1; a <= k; a++) set(a, true);
    else for (let a = reveal.shown; a > k; a--) set(a, false);
    if (fin !== reveal.solved) {
      for (const w of byAt.get(N + 1) ?? []) {
        w.toggleAttribute("data-m", !fin);
        w.toggleAttribute("data-fin", fin);
      }
      reveal.solved = fin;
    }
    for (const w of cur) delete w.dataset["cur"];
    cur = byAt.get(k) ?? [];
    for (const w of cur) w.dataset["cur"] = "";
    paintSide(k, fin);
    reveal.shown = k;
    if (scroll && follow && cur[0])
      scroller.scrollTo({ top: cur[0].offsetTop - scroller.clientHeight / 2, behavior: "instant" });
    queueMap();
  };
  // the playhead ticks every animation frame while playing; most ticks change nothing here
  const update = (ph: PH) => {
    const fin = ph.T >= game.timing.durationMs;
    if (ph.k !== reveal.shown || fin !== reveal.solved) paint(ph.k, fin, true);
  };
  el.addEventListener("click", (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (t?.closest("#follow")) {
      follow = !follow;
      q("#follow").setAttribute("aria-pressed", String(follow));
    }
  });
  scroller.addEventListener("pointerover", (e) => {
    const w =
      e.target instanceof Element ? e.target.closest<HTMLElement>(".w:not([data-m])") : null;
    if (!w || w.dataset["tip"]) return;
    const at = Number(w.dataset["at"]);
    const g = game.guesses[at - 1];
    if (g) {
      w.dataset["tip"] = `found by “${g.w}” · guess ${at} · ${who(L, g.p)}`;
      w.dataset["seek"] = String(at);
    } else w.dataset["tip"] = "no guess ever matched this word";
  });
  reveal.shown = k0;
  reveal.solved = fin0;
  paint(k0, fin0, false);
  return { onPlayhead: update };
};
