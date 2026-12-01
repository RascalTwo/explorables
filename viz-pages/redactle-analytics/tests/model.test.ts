import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  editDistance,
  fmtClock,
  fmtSecs,
  guessesAt,
  load,
  median,
  milestones,
  pct,
  playerStats,
  silences,
  spearman,
} from "../model.js";
import type { Article, Game } from "../types.js";
import { must } from "@viz/kit";

const read = async <T>(f: string): Promise<T> =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- test reads our own data files, typed by types.ts
  JSON.parse(await readFile(`${viz.dir}/data/${f}`, "utf8")) as T;
const loadGame = async (id: string) => {
  const game = await read<Game>(`${id}.json`);
  return load(game, await read<Article>(game.articleFile));
};

describe("the Riga game", () => {
  it("should never reveal more new words in a guess than the guess scored hits", async () => {
    const L = await viz.given("the Riga game loaded from its data files", async () =>
      loadGame("riga"),
    );
    await viz.when("comparing each guess's newly revealed words with its recorded hit count");
    await viz.then("new <= hits everywhere (a guess can't unmask a word it didn't match)", () => {
      for (const g of L.game.guesses) expect(must(L.newWords[g.n])).toBeLessThanOrEqual(g.h);
    });
    await viz.then("the cumulative curve ends at the sum of the per-guess reveals", () => {
      expect(L.cum.at(-1)).toBe(L.newWords.reduce((a, b) => a + b, 0));
    });
  });

  it("should add up the per-player stats to the team totals", async () => {
    const L = await viz.given("the loaded game", async () => await loadGame("riga"));
    const ps = await viz.when("the per-player stats are computed", () => playerStats(L));
    await viz.then(
      "guesses and revealed words sum to the whole-game numbers, and the spectator has none",
      () => {
        expect(ps.reduce((s, p) => s + p.guesses, 0)).toBe(123);
        expect(ps.reduce((s, p) => s + p.newWords, 0)).toBe(must(L.cum.at(-1)));
        expect(ps.find((p) => p.player.id === 95)?.guesses).toBe(0);
      },
    );
  });

  it("should find the 20 s-to-minutes silences and the milestone times in order", async () => {
    const L = await viz.given("recorded timing", async () => await loadGame("riga"));
    const m = await viz.when("reading milestones and silences", () =>
      milestones(L).filter((x) => x.t !== null),
    );
    await viz.then(
      "milestone times only go forward, and the longest silence is the 27-minute-in lull's neighbour (> 2 min)",
      () => {
        expect(m.map((x) => must(x.t))).toEqual(m.map((x) => must(x.t)).toSorted((a, b) => a - b));
        expect(must(silences(L, 1)[0]).ms).toBeGreaterThan(120_000);
      },
    );
    await viz.then("the playhead maps time back to a guess count", () => {
      expect(guessesAt(L, 0)).toBe(0);
      expect(guessesAt(L, L.game.timing.durationMs)).toBe(123);
    });
  });

  it("should flag a miss that is a letter or two off a word in the article", async () => {
    const L = await viz.given(
      "Riga's recorded guesses, including 'tallin' (0 hits; the article says Tallinn)",
      async () => await loadGame("riga"),
    );
    const i = await viz.when("classifying", () =>
      L.game.guesses.findIndex((g) => g.w === "tallin"),
    );
    await viz.then(
      "it is a near-miss pointing at the real word, while a miss with no look-alike stays a plain miss",
      () => {
        expect(L.classes[i]).toBe("near");
        expect(L.nearMiss.get(i + 1)).toBe("tallinn");
        expect(L.classes[L.game.guesses.findIndex((g) => g.w === "task")]).toBe("miss");
      },
    );
  });

  it("should not call a zero-hit guess a near miss of the very word it spelled", async () => {
    const riga = await viz.given(
      "Riga with its hit counts, and a word the article has",
      async () => {
        const game = await read<Game>("riga.json");
        return { game, article: await read<Article>(game.articleFile) };
      },
    );
    const L = await viz.when(
      "the first long guess that scored hits is recorded as scoring none",
      () => {
        const at = riga.game.guesses.findIndex((g) => g.h > 0 && g.w.length >= 5);
        const guesses = riga.game.guesses.map((g, i) => (i === at ? { ...g, h: 0 } : g));
        return {
          at,
          word: (riga.game.guesses[at]?.w ?? "").toLowerCase(),
          loaded: load({ ...riga.game, guesses }, riga.article),
        };
      },
    );
    await viz.then("the word is never offered as its own correction", () => {
      expect(L.at).toBeGreaterThanOrEqual(0);
      expect(L.loaded.nearMiss.get(L.at + 1)).not.toBe(L.word);
    });
  });
});

describe("the Russian Revolution game", () => {
  it("should spread guesses evenly across the recorded duration when no per-guess times exist", async () => {
    const L = await viz.given("a game with uniform timing", async () =>
      loadGame("russian-revolution"),
    );
    await viz.when("reading its guess times and baselines");
    await viz.then(
      "its last guess lands exactly at the duration and none carries a real timestamp",
      () => {
        expect(L.t.at(-1)).toBe(L.game.timing.durationMs);
        expect(L.game.guesses.every((g) => g.t === undefined)).toBe(true);
      },
    );
    await viz.then(
      'it has the same baselines as Riga, built from its own lemma tables: one best-available figure per guess, and "war" (109 words) is the single biggest word',
      () => {
        expect(L.game.oracle?.bestAvail).toHaveLength(218);
        expect(L.game.oracle?.greedy[0]).toEqual({ w: "war", gain: 109 });
      },
    );
  });
});

describe("the Electrical engineering game", () => {
  it("should load the third room with its own baseline and site statistics", async () => {
    const L = await viz.given(
      "the Electrical engineering game loaded from its data files",
      async () => loadGame("electrical-engineering"),
    );
    await viz.when("reading its guesses, baselines and stats");
    await viz.then(
      "all 62 guesses are there, the naive guesser plays Riga's words, and the site stats were captured",
      () => {
        expect(L.game.guesses).toHaveLength(62);
        expect(L.game.oracle?.priorFrom).toBe("Riga");
        expect(L.game.oracle?.greedy[0]).toEqual({ w: "systems", gain: 62 });
        expect(L.game.siteStats?.playedCount).toBe(241);
        expect(L.game.timing.kind).toBe("recorded");
        expect(L.game.guesses.every((g) => g.t !== undefined)).toBe(true);
      },
    );
  });
});

describe("editDistance", () => {
  it("should count single edits and bail above the cap", async () => {
    await viz.given("a misspelling, identical words, and a pair further apart than the cap");
    await viz.when("edit distances are computed");
    await viz.then("single edits are counted and a pair above the cap bails", () => {
      expect(editDistance("belguin", "belgium")).toBe(2); // one swap + one substitution
      expect(editDistance("cat", "cat")).toBe(0);
      expect(editDistance("abc", "xyzabc", 2)).toBe(3);
    });
  });
});

describe("spearman", () => {
  it("should give 1 for a monotone relation, -1 for a reversed one, and handle ties", async () => {
    await viz.given("a monotone pair, a reversed pair, a constant series and a tied series");
    await viz.when("their rank correlations are computed");
    await viz.then("monotone gives 1, reversed gives -1, and ties are handled", () => {
      expect(spearman([1, 2, 3, 4], [10, 20, 30, 99])).toBeCloseTo(1);
      expect(spearman([1, 2, 3, 4], [4, 3, 2, 1])).toBeCloseTo(-1);
      expect(spearman([1, 2, 3], [5, 5, 5])).toBeNaN();
      expect(spearman([1, 2, 2, 3], [1, 2, 2, 3])).toBeCloseTo(1);
    });
  });
});

describe("the numbers the tabs print", () => {
  it("should take the middle of an odd list, the mean of the middle two of an even one, and nothing from an empty one", async () => {
    const lists = await viz.given("an odd, an even and an empty list", () => ({
      odd: [9, 1, 5],
      even: [4, 1, 3, 2],
      none: [],
    }));
    const m = await viz.when("each is reduced to its median", () => ({
      odd: median(lists.odd),
      even: median(lists.even),
      none: median(lists.none),
    }));
    await viz.then("the odd one is 5, the even one 2.5 and the empty one NaN", () => {
      expect(m.odd).toBe(5);
      expect(m.even).toBe(2.5);
      expect(m.none).toBeNaN();
    });
  });

  it("should write a time as minutes and seconds, short gaps as seconds, and a share as a percentage", async () => {
    const ms = await viz.given("a pause of 45 s, one of 125 s and one that is negative", () => [
      45_000, 125_000, -3000,
    ]);
    const shown = await viz.when("each is written the way the tabs write it", () => ({
      clock: ms.map((x) => fmtClock(x)),
      secs: ms.map((x) => fmtSecs(x)),
      whole: pct(0.5),
      tenths: pct(0.1234, 1),
    }));
    await viz.then(
      "clocks are m:ss and never negative, 45 s stays seconds, shares round as asked",
      () => {
        expect(shown.clock).toEqual(["0:45", "2:05", "0:00"]);
        expect(shown.secs).toEqual(["45s", "2:05", "-3s"]);
        expect(shown.whole).toBe("50%");
        expect(shown.tenths).toBe("12.3%");
      },
    );
  });

  it("should list the five longest silences when no count is asked for", async () => {
    const L = await viz.given("the Riga game", async () => loadGame("riga"));
    const top = await viz.when("silences are listed with the default count", () => silences(L));
    await viz.then("there are five, longest first", () => {
      expect(top).toHaveLength(5);
      expect(top.map((x) => x.ms)).toEqual(top.map((x) => x.ms).toSorted((a, b) => b - a));
    });
  });
});

describe("a game with no per-guess times", () => {
  it("should give every player a gap list that is empty, not invented", async () => {
    const L = await viz.given("the Russian Revolution game, timed evenly", async () =>
      loadGame("russian-revolution"),
    );
    const ps = await viz.when("the per-player stats are computed", () => playerStats(L));
    await viz.then("no player has pause gaps to report", () => {
      expect(ps.length).toBeGreaterThan(0);
      expect(ps.every((p) => p.gaps.length === 0)).toBe(true);
    });
  });
});
