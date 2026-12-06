/** Replay tab's minimap: the whole article to scale, one tick per word, with a draggable window for what is on screen. */
import type { Ctx } from "./ui.js";
import { pcolor } from "./ui.js";
import { must } from "@viz/kit";

/** How far the replay has revealed the article; the replay tab owns it, the minimap only reads it. */
export interface Reveal {
  shown: number;
  solved: boolean;
}

/** Mounts the minimap onto the replay tab's markup; returns the repaint request for when the reveal changes. */
export function mountMinimap(
  el: HTMLElement,
  c: Ctx,
  scroller: HTMLElement,
  reveal: Reveal,
  onExplore: () => void,
): { queueMap: () => void } {
  const { L } = c;
  const { game } = L;
  const q = (id: string) => must(el.querySelector<HTMLElement>(id));
  // ── minimap: every word drawn at its real laid-out position, shrunk to the strip's height
  const mm = q("#minimap");
  const cv = must(el.querySelector<HTMLCanvasElement>("#mapCanvas"));
  const win = q("#mapWin");
  const wordEls = [...el.querySelectorAll<HTMLElement>(".w")];
  const rootStyle = getComputedStyle(document.documentElement);
  const textColor = rootStyle.getPropertyValue("--text").trim();
  const mutedColor = rootStyle.getPropertyValue("--muted").trim();
  const cssVar = (v: string) => rootStyle.getPropertyValue(v.slice(4, -1)).trim();
  const playerColor = new Map(game.players.map((p) => [p.id, cssVar(pcolor(p.id))]));
  const found = L.article.blocks.flatMap((b) => b.parts.filter((p) => typeof p !== "string"));
  const wordAt = found.map((w) => w.at);
  const wordColor = found.map((w) => playerColor.get(w.player ?? -1) ?? mutedColor);
  let rects: { x: number; y: number; w: number }[] = [];
  let mapDirty = true;
  let mapFrame = 0;
  const paintWin = () => {
    const h = mm.clientHeight;
    const full = Math.max(1, scroller.scrollHeight);
    const range = Math.max(0, full - scroller.clientHeight);
    const thumb = Math.min(h, Math.max(8, (h * scroller.clientHeight) / full));
    const frac = range ? scroller.scrollTop / range : 0;
    win.style.height = `${thumb}px`;
    win.style.top = `${frac * (h - thumb)}px`;
    mm.setAttribute("aria-valuenow", String(Math.round(frac * 100)));
    mm.setAttribute("aria-valuetext", `${Math.round(frac * 100)}% through the article`);
  };
  const layout = (w: number, h: number) => {
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    cv.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sb = scroller.getBoundingClientRect();
    const full = Math.max(1, scroller.scrollHeight);
    rects = wordEls.map((we) => {
      const r = we.getBoundingClientRect();
      return {
        x: 3 + ((r.left - sb.left) / scroller.clientWidth) * (w - 12),
        y: 3 + ((r.top - sb.top + scroller.scrollTop) / full) * (h - 6),
        w: Math.max(1, (r.width / scroller.clientWidth) * (w - 12)),
      };
    });
    mapDirty = false;
  };
  const drawMap = () => {
    mapFrame = 0;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const w = mm.clientWidth;
    const h = mm.clientHeight;
    if (mapDirty) layout(w, h);
    ctx.clearRect(0, 0, w, h);
    // 0 hidden, 1 found, 2 the current guess; drawn in that order so nothing paints over the current one
    const now = reveal.shown;
    const kind = wordAt.map((a) => (a === now && now > 0 ? 2 : a <= now || reveal.solved ? 1 : 0));
    for (const pass of [0, 1, 2]) {
      ctx.globalAlpha = must([0.13, 0.8, 1][pass]);
      for (const [i, r] of rects.entries()) {
        if (kind[i] !== pass) continue;
        ctx.fillStyle = must([mutedColor, must(wordColor[i]), textColor][pass]);
        ctx.fillRect(r.x, r.y, r.w, pass === 2 ? 2 : 1);
        if (pass === 2) ctx.fillRect(w - 5, r.y, 3, 2);
      }
    }
    ctx.globalAlpha = 1;
    paintWin();
  };
  const queueMap = () => {
    if (!mapFrame) mapFrame = requestAnimationFrame(drawMap);
  };
  const explore = (top: number) => {
    onExplore();
    scroller.scrollTo({ top, behavior: "instant" });
    paintWin();
  };
  let grab = 0;
  const dragTo = (clientY: number) => {
    const b = mm.getBoundingClientRect();
    const thumb = win.getBoundingClientRect().height;
    const frac = Math.min(1, Math.max(0, (clientY - b.top - grab) / Math.max(1, b.height - thumb)));
    explore(frac * (scroller.scrollHeight - scroller.clientHeight));
  };
  mm.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    mm.focus();
    const t = win.getBoundingClientRect();
    grab = e.clientY >= t.top && e.clientY <= t.bottom ? e.clientY - t.top : t.height / 2;
    mm.setPointerCapture(e.pointerId);
    dragTo(e.clientY);
  });
  mm.addEventListener("pointermove", (e) => {
    if (mm.hasPointerCapture(e.pointerId)) dragTo(e.clientY);
  });
  mm.addEventListener("pointerup", (e) => {
    if (mm.hasPointerCapture(e.pointerId)) mm.releasePointerCapture(e.pointerId);
  });
  mm.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      explore(scroller.scrollTop + e.deltaY * (e.deltaMode === 1 ? 24 : 1));
    },
    { passive: false },
  );
  mm.addEventListener("keydown", (e) => {
    const page = scroller.clientHeight;
    const step = { ArrowDown: 60, ArrowUp: -60, PageDown: page, PageUp: -page }[e.key] ?? 0;
    if (!step && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    explore(
      e.key === "Home" ? 0 : e.key === "End" ? scroller.scrollHeight : scroller.scrollTop + step,
    );
  });
  scroller.addEventListener("scroll", paintWin, { passive: true });
  const relayout = new ResizeObserver(() => {
    mapDirty = true;
    queueMap();
  });
  relayout.observe(scroller);
  relayout.observe(mm);
  return { queueMap };
}
