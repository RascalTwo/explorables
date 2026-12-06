/* oxlint-disable eslint/no-await-in-loop, eslint/require-unicode-regexp, typescript/explicit-module-boundary-types, typescript/no-unsafe-argument, typescript/no-unsafe-assignment, typescript/no-unsafe-call, typescript/no-unsafe-member-access, typescript/no-unsafe-return, unicorn/no-anonymous-default-export -- verify-time browser script: puppeteer is untyped here and steps must run in order */
import assert from "node:assert/strict";

const TABS = ["overview", "timeline", "tempo", "strategy", "efficiency", "replay"];

export default async (page, { shot }) => {
  await page.setViewport({ width: 1280, height: 1900 });
  // GIVEN Riga (the default game), WHEN each tab opens, THEN it renders without console errors (verify reads them).
  for (const t of TABS) {
    await page.click(`[data-tab="${t}"]`);
    await page.waitForSelector("main > div > *");
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot(`riga-${t}`);
  }
  // GIVEN the Compare section, WHEN it opens, THEN the per-game controls (game pills, playhead, tabs) are gone.
  await page.click('[data-section="compare"]');
  await page.waitForSelector("main > div > *");
  assert.equal(await page.$eval("#gameView", (e) => e.hidden), true);
  assert.ok(await page.$eval("main", (e) => (e.textContent ?? "").includes("Riga")));
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot("compare");
  // GIVEN the Data section, WHEN a guess row is clicked, THEN that game's Article replay opens at the guess.
  await page.click('[data-section="data"]');
  await page.waitForSelector("tr[data-open]");
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot("data");
  await page.select("#fgame", "russian-revolution");
  assert.match(
    await page.$eval("tr[data-open]", (e) => e.dataset.open ?? ""),
    /^russian-revolution:/,
  );
  await page.click('tr[data-open="russian-revolution:3"]');
  assert.equal(await page.$eval("#gameView", (e) => e.hidden), false);
  assert.equal(
    await page.$eval('[data-tab="replay"]', (e) => e.getAttribute("aria-selected")),
    "true",
  );
  assert.match(await page.$eval("#clockSub", (e) => e.textContent ?? ""), /guess 3 \/ 218/);
  await page.click('[data-game="riga"]');
  // GIVEN the replay tab, WHEN rewound to the start, THEN every word is masked.
  await page.click('[data-tab="replay"]');
  await page.click("#bHome");
  assert.equal(await page.$$eval(".w:not([data-m])", (els) => els.length), 0);
  // WHEN the playhead moves to guess 1 ("party"), THEN exactly its 6 hits unmask.
  await page.click("#bNext");
  assert.equal(await page.$$eval(".w:not([data-m])", (els) => els.length), 6);
  assert.match(await page.$eval("#nowWord", (e) => e.textContent ?? ""), /party/);
  // GIVEN the minimap, WHEN clicking 75% down it, THEN the article scrolls there, Follow turns off and the guess stays.
  const box = await (await page.$("#minimap")).boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.75);
  const frac = await page.$eval(
    "#articleScroll",
    (e) => e.scrollTop / (e.scrollHeight - e.clientHeight),
  );
  assert.ok(frac > 0.55 && frac < 0.95, `scrolled to ${frac}`);
  assert.equal(await page.$eval("#follow", (e) => e.getAttribute("aria-pressed")), "false");
  assert.match(await page.$eval("#nowWord", (e) => e.textContent ?? ""), /party/);
  // WHEN pressing Home on the focused map, THEN the article returns to the top.
  await page.keyboard.press("Home");
  assert.equal(await page.$eval("#articleScroll", (e) => e.scrollTop), 0);
  // THEN the map has painted coloured ticks for the 6 found words (not a blank canvas).
  assert.ok(
    await page.$eval("#mapCanvas", (c) =>
      c
        .getContext("2d")
        .getImageData(0, 0, c.width, c.height)
        .data.some((v, i) => i % 4 === 3 && v > 0),
    ),
  );
  // WHEN seeking to the end, THEN the solve opens every word.
  await page.click("#bEnd");
  assert.equal(await page.$$eval(".w[data-m]", (els) => els.length), 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  // WHEN switching to the older game, THEN the Tempo tab says there is no per-guess timing.
  await page.click('[data-game="russian-revolution"]');
  await page.click('[data-tab="tempo"]');
  assert.match(await page.$eval(".notice", (e) => e.textContent ?? ""), /No per-guess timing/);
  await shot("rr-tempo");
  for (const t of ["overview", "timeline", "efficiency", "replay"]) {
    await page.click(`[data-tab="${t}"]`);
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot(`rr-${t}`);
    // THEN the older game now has the clairvoyant baseline on the efficiency tab.
    if (t === "efficiency")
      assert.match(await page.$eval("main", (e) => e.textContent ?? ""), /Dashed line/);
  }
  // WHEN switching to the third game, THEN its efficiency tab names Riga as the naive guesser's source.
  await page.click('[data-game="electrical-engineering"]');
  await page.click('[data-tab="efficiency"]');
  assert.match(await page.$eval("main", (e) => e.textContent ?? ""), /different article \(Riga\)/);
  for (const t of ["overview", "timeline", "efficiency", "replay", "tempo"]) {
    await page.click(`[data-tab="${t}"]`);
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot(`ee-${t}`);
  }
  // THEN its timing is recorded (from the room WebSocket), so Tempo draws instead of explaining why it cannot.
  assert.equal(await page.$(".notice"), null);
  // WHEN switching to the fourth game, THEN its 76 guesses (the socket's repeats dropped) replay to the end.
  await page.click('[data-game="east-india-company"]');
  for (const t of ["overview", "timeline", "efficiency", "tempo", "replay"]) {
    await page.click(`[data-tab="${t}"]`);
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot(`eic-${t}`);
  }
  await page.click("#bEnd");
  assert.match(await page.$eval("#clockSub", (e) => e.textContent ?? ""), /guess 76 \/ 76/);
  // WHEN switching to the fifth game, THEN its 105 guesses (the socket's repeats dropped) replay to the end.
  await page.click('[data-game="elementary-particle"]');
  for (const t of ["overview", "efficiency", "replay"]) {
    await page.click(`[data-tab="${t}"]`);
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot(`ep-${t}`);
  }
  await page.click("#bEnd");
  assert.match(await page.$eval("#clockSub", (e) => e.textContent ?? ""), /guess 105 \/ 105/);
};
