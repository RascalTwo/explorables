/** Strategy tab: what kind of guesses people made, runs of probing, near-misses, and the finds that mattered. */
import { esc, must } from "@viz/kit";
import type { GuessClass, Loaded } from "./model.js";
import { CLASS_LABEL, fmtClock, pct } from "./model.js";
import type { Ctx, TabFn } from "./ui.js";
import { CLASS_COLOR, markAttr, pcolor, section, tipAttr, who } from "./ui.js";

const CLASSES: GuessClass[] = ["word", "place", "number", "near", "miss"];

const classTable = (L: Loaded): string => {
  const N = L.game.guesses.length;
  const rows = CLASSES.map((cl) => {
    const idx = L.game.guesses.filter((_, i) => L.classes[i] === cl);
    const scored = idx.filter((g) => g.h > 0).length;
    const newSum = idx.reduce((s, g) => s + must(L.newWords[g.n]), 0);
    return `<tr><td><span class="swatch" style="background:${CLASS_COLOR[cl]}"></span> ${CLASS_LABEL[cl]}</td><td class="n">${idx.length}</td><td class="n">${pct(idx.length / N)}</td><td class="n">${idx.length > 0 ? pct(scored / idx.length) : "–"}</td><td class="n">${idx.length > 0 ? (newSum / idx.length).toFixed(1) : "–"}</td></tr>`;
  }).join("");
  return `<table class="tbl"><thead><tr><th>kind of guess</th><th class="n">count</th><th class="n">share</th><th class="n">scored</th><th class="n">new words each</th></tr></thead><tbody>${rows}</tbody></table>`;
};

const byPlayer = (L: Loaded): string => {
  const ids = L.game.players.filter((p) => L.game.guesses.some((g) => g.p === p.id));
  return ids
    .map((p) => {
      const mine = L.game.guesses.filter((g) => g.p === p.id);
      const segs = CLASSES.map((cl) => {
        const gs = mine.filter((g) => L.classes[g.n - 1] === cl);
        return gs.length > 0
          ? `<div class="seg-bar" style="flex:${gs.length};background:${CLASS_COLOR[cl]}" ${tipAttr(
              `${who(L, p.id)} · ${CLASS_LABEL[cl]}: ${gs.length}\n${gs
                .slice(0, 12)
                .map((g) => g.w)
                .join(", ")}${gs.length > 12 ? "…" : ""}`,
            )} ${markAttr(`class-${p.id}-${cl}`, `${who(L, p.id)} ${CLASS_LABEL[cl]} guesses`)}>${gs.length}</div>`
          : "";
      }).join("");
      return `<div class="class-row"><div class="who">${p.emoji} ${esc(p.label)}<small>${mine.length} guesses</small></div><div class="class-bar">${segs}</div></div>`;
    })
    .join("");
};

type Run = { cl: GuessClass; from: number; to: number };
const runs = (L: Loaded, min = 3): Run[] => {
  const out: Run[] = [];
  let start = 0;
  for (let i = 1; i <= L.classes.length; i++) {
    if (i === L.classes.length || L.classes[i] !== L.classes[start]) {
      if (
        i - start >= min &&
        (L.classes[start] === "place" ||
          L.classes[start] === "number" ||
          L.classes[start] === "miss")
      )
        out.push({ cl: must(L.classes[start]), from: start + 1, to: i });
      start = i;
    }
  }
  return out;
};

export const strategy: TabFn = (el, c: Ctx) => {
  const { L } = c;
  const rec = L.game.timing.kind === "recorded";
  const tiles = L.game.guesses
    .map((g) => {
      const cl = must(L.classes[g.n - 1]);
      const nw = must(L.newWords[g.n]);
      return `<button class="tile" data-seek="${g.n}" style="--cc:${CLASS_COLOR[cl]};--pc:${pcolor(g.p)};--fill:${Math.min(1, Math.sqrt(nw / 60)).toFixed(2)}" ${tipAttr(`#${g.n} · ${who(L, g.p)}${rec ? ` · ${fmtClock(must(L.t[g.n]))}` : ""}\n“${g.w}” → ${g.h} hits, ${nw} new\n${CLASS_LABEL[cl]}${L.nearMiss.has(g.n) ? ` (looks like “${L.nearMiss.get(g.n)}”)` : ""}`)} ${markAttr(`tile-${g.n}`, `Guess ${g.n}: ${g.w}`)}><span class="w">${esc(g.w)}</span><span class="nw">${nw ? "+" + nw : g.h ? "·" : ""}</span></button>`;
    })
    .join("");
  const rs = runs(L);
  const finds = [...L.game.guesses]
    .toSorted((a, b) => must(L.newWords[b.n]) - must(L.newWords[a.n]))
    .slice(0, 12);
  const maxNew = must(L.newWords[must(finds[0]).n]);
  const near = L.game.guesses.filter((g) => L.nearMiss.has(g.n));
  const legend = `<div class="legend">${CLASSES.map((cl) => `<span class="legend-item"><span class="swatch" style="background:${CLASS_COLOR[cl]}"></span>${CLASS_LABEL[cl]}</span>`).join("")}</div>`;
  el.innerHTML =
    section(
      "What kind of guesses",
      "Every guess sorted by simple rules: numbers and ordinals; place names (a built-in list of countries, regions and cities); near-misses (a miss within 1–2 letters of a word that <i>is</i> in the article, same first three letters); other scored words; other misses. The rules are heuristics, not a dictionary.",
      `${byPlayer(L)}${legend}${classTable(L)}`,
    ) +
    section(
      "Every guess in order",
      "One tile per guess, reading left → right. Tile colour = kind of guess; the <b>bar underneath</b> is the player; the number is the new words it opened. Tiles after the playhead fade. Click to jump.",
      `<div class="mosaic" id="mosaic">${tiles}</div>`,
    ) +
    `<div class="two">` +
    section(
      "Biggest finds",
      "The twelve guesses that opened the most new words.",
      `<div class="finds">${finds
        .map(
          (g) =>
            `<div class="find-row" data-seek="${g.n}" ${tipAttr(`#${g.n} ${who(L, g.p)}${rec ? ` · ${fmtClock(must(L.t[g.n]))}` : ""}`)}><span class="fw">${esc(g.w)}</span><span class="fbar"><i style="width:${(must(L.newWords[g.n]) / maxNew) * 100}%;background:${pcolor(g.p)}"></i></span><span class="fn">${L.newWords[g.n]}</span><span class="fp">${L.game.players.find((p) => p.id === g.p)?.emoji ?? ""} #${g.n}</span></div>`,
        )
        .join("")}</div>`,
    ) +
    section(
      "Runs and near-misses",
      "Streaks of three or more guesses of the same kind (probing a theme, or going cold), and misses that were one slip from a real article word.",
      `<ul class="find-list">${
        rs
          .map(
            (r) =>
              `<li data-seek="${r.from}" class="clickable"><span class="swatch" style="background:${CLASS_COLOR[r.cl]}"></span> <b>#${r.from}–${r.to}</b> ${CLASS_LABEL[r.cl]} ×${r.to - r.from + 1}: ${L.game.guesses
                .slice(r.from - 1, r.to)
                .map((g) => esc(g.w))
                .join(" → ")}</li>`,
          )
          .join("") || "<li>No runs of three or more.</li>"
      }</ul>
       <h3>Near-misses</h3><ul class="find-list">${near.map((g) => `<li data-seek="${g.n}" class="clickable">#${g.n} “${esc(g.w)}” (${g.h} hits) looks like “${esc(L.nearMiss.get(g.n) ?? "")}” in the article</li>`).join("") || "<li>None.</li>"}</ul>`,
    ) +
    `</div>`;
  return {
    onPlayhead(ph) {
      for (const t of el.querySelectorAll<HTMLElement>(".tile"))
        t.toggleAttribute("data-future", Number(t.dataset["seek"]) > ph.k);
    },
  };
};
