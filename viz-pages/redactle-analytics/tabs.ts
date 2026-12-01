/** The view registry: one import for the shell instead of eight. */
import { compare } from "./tab-compare.js";
import { dataTab } from "./tab-data.js";
import { efficiencyTab } from "./tab-efficiency.js";
import { overview } from "./tab-overview.js";
import { replay } from "./tab-replay.js";
import { strategy } from "./tab-strategy.js";
import { tempo } from "./tab-tempo.js";
import { timeline } from "./tab-timeline.js";
import type { TabFn } from "./ui.js";

export const TABS: { id: string; label: string; fn: TabFn }[] = [
  { id: "overview", label: "Overview", fn: overview },
  { id: "timeline", label: "Timeline", fn: timeline },
  { id: "tempo", label: "Tempo", fn: tempo },
  { id: "strategy", label: "Strategy", fn: strategy },
  { id: "efficiency", label: "Efficiency", fn: efficiencyTab },
  { id: "replay", label: "Article replay", fn: replay },
];

/** Top-level sections. "games" owns the per-game tabs above; the others span every game and need no playhead. */
export const SECTIONS: { id: "games" | "compare" | "data"; label: string; fn?: TabFn }[] = [
  { id: "games", label: "Games" },
  { id: "compare", label: "Compare games", fn: compare },
  { id: "data", label: "Data", fn: dataTab },
];
