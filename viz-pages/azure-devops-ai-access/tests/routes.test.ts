import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { APPS, ROUTES, fillOrg, normalizeOrg, routeFor, scriptFor, stepsFor } from "../routes.ts";

const prompt = readFileSync(`${import.meta.dirname}/../assets/setup-prompt.md`, "utf8");

describe("choosing a route", () => {
  it("should send a standalone organization to the local route from every app", async () => {
    const apps = await viz.given(
      "every listed app",
      () => ["claude-desktop", "claude-code", "copilot", "cursor", "codex"] as const,
    );
    const routes = await viz.when("each uses a standalone organization", () =>
      apps.map((a) => routeFor(a, "standalone")),
    );
    await viz.then("each takes the local route", () => {
      expect(new Set(routes)).toEqual(new Set(["local"]));
    });
  });

  it("should follow Microsoft's support list for an Entra organization", async () => {
    await viz.given("an organization connected to Entra");
    const r = await viz.when("each app looks up its route", () => ({
      desktop: routeFor("claude-desktop", "entra"),
      code: routeFor("claude-code", "entra"),
      copilot: routeFor("copilot", "entra"),
      cursor: routeFor("cursor", "entra"),
      codex: routeFor("codex", "entra"),
    }));
    await viz.then("each gets the route Microsoft documents", () => {
      expect(r).toEqual({
        desktop: "local",
        code: "remote-reg",
        copilot: "remote",
        cursor: "remote-reg",
        codex: "local",
      });
    });
  });
});

describe("reading the organization name", () => {
  it("should accept names and addresses, and strip anything unsafe for a shell", async () => {
    const inputs = await viz.given("what someone might paste", () => [
      "contoso",
      "https://dev.azure.com/contoso/Project",
      "contoso.visualstudio.com",
      'a"; rm -rf ~ #',
      "--evil",
    ]);
    const out = await viz.when("each is normalized", () => inputs.map(normalizeOrg));
    await viz.then("only a bare, safe name remains", () => {
      expect(out).toEqual(["contoso", "contoso", "contoso", "arm-rf", "evil"]);
    });
  });
});

describe("filling in the commands", () => {
  it("should fit the setup script to each operating system without breaking its code", async () => {
    await viz.given("the setup script from the published prompt");
    const mac = await viz.when("it is prepared for a Mac", () =>
      scriptFor(prompt, "mac", "contoso"),
    );
    const win = await viz.when("it is prepared for Windows", () =>
      scriptFor(prompt, "windows", "contoso"),
    );
    await viz.then("both name the organization once and keep the variable", () => {
      expect(mac).toContain('const ORG = "contoso"');
      expect(mac).toContain("dev.azure.com/${ORG}/_apis");
    });
    await viz.then("each has the wrapper its shell needs", () => {
      expect(mac.startsWith("node <<'ADO_SETUP'\n") && mac.endsWith("\nADO_SETUP")).toBe(true);
      expect(win.startsWith("@'\n") && win.endsWith("\n'@ | node -")).toBe(true);
    });
  });

  it("should give every app and route four steps, with no placeholder once a name is known", async () => {
    await viz.given("an organization named contoso");
    const all = await viz.when("every combination is built", () =>
      (["local", "remote", "remote-reg"] as const).flatMap((r) =>
        (["claude-desktop", "claude-code", "cursor"] as const).map((a) =>
          stepsFor(r, a, "mac", "contoso", prompt),
        ),
      ),
    );
    await viz.then("each has four steps", () => {
      expect(new Set(all.map((s) => s.length))).toEqual(new Set([4]));
    });
    await viz.then("no command still shows the placeholder", () => {
      const shown = all
        .flat()
        .flatMap((s) => s.code.map((c) => c.text))
        .join("\n")
        .replaceAll(/const ORG = "contoso"|\$\{ORG\}|, ORG,|organization \$\{ORG\}/gu, "");
      expect(/\bORG\b/u.test(shown)).toBe(false);
      expect(fillOrg("ORG", "")).toBe("ORG");
    });
  });
});

describe("the page", () => {
  it("should let a reader pick a route and carry their organization into the commands", async () => {
    const page = await viz.given("the page", async () => viz.open());
    await viz.when("the reader enters an organization", async () =>
      page.type("#org", "https://dev.azure.com/contoso"),
    );
    await viz.when("the reader picks Claude Code on an Entra organization", async () =>
      page.click('[data-app="claude-code"][data-org="entra"]'),
    );
    await viz.when("the reader goes to step 2", async () => page.click("#next"));
    await viz.then("the route and command match", async () => {
      expect(await page.$eval("#route-name", (e) => e.textContent)).toBe(
        "Remote server with an app registration",
      );
      expect(await page.$eval("#detail", (e) => e.textContent)).toContain(
        "https://mcp.dev.azure.com/contoso",
      );
      expect(await page.$eval("#position", (e) => e.textContent)).toBe("2 / 4");
    });
  });

  it("should walk all four steps for every app, organization type and computer", async () => {
    const page = await viz.given("the page", async () => viz.open());
    const seen = await viz.when("the reader walks every combination to its last step", async () =>
      page.evaluate(
        (apps) => {
          const click = (sel: string) => document.querySelector<HTMLElement>(sel)?.click();
          const read = (sel: string) => document.querySelector(sel)?.textContent ?? "";
          const out: string[] = [];
          for (const app of apps)
            for (const org of ["entra", "standalone"])
              for (const os of ["mac", "windows"]) {
                click(`[data-app="${app}"][data-org="${org}"]`);
                click(`[data-os="${os}"]`);
                for (let step = 1; step < 4; step++) click("#next");
                out.push(`${app}/${org}/${os}: ${read("#route-name")} at ${read("#position")}`);
              }
          return out;
        },
        APPS.map((a) => a.id),
      ),
    );
    await viz.then("each ends on step 4 of the route its app and organization take", () => {
      const want = APPS.flatMap((app) =>
        (["entra", "standalone"] as const).flatMap((org) =>
          (["mac", "windows"] as const).map(
            (os) => `${app.id}/${org}/${os}: ${ROUTES[routeFor(app.id, org)].name} at 4 / 4`,
          ),
        ),
      );
      expect(seen).toEqual(want);
    });
  });

  it("should carry the published prompt word for word in the page's HTML", async () => {
    const page = await viz.given("the page", async () => viz.open());
    const shown = await viz.when("an agent reads the prompt block", async () =>
      page.$eval("#prompt", (e) => e.textContent),
    );
    await viz.then("it matches the Markdown file exactly", () => {
      expect(shown).toBe(prompt);
    });
  });
});
