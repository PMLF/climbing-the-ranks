import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  currentScene,
  newGame,
  nextWeek,
  submitChoice,
  submitFullTime,
  submitKickOff,
  submitMoment,
  submitTraining,
} from "../src/game/game";
import { matchView } from "../src/game/matchplay";
import { emptyPoints } from "../src/game/player";
import type { Save } from "../src/game/state";

const KEY = "climbing-the-ranks:save";

/** A striker's career, played until a chance to shoot comes in the middle of a match. */
function atChance(): Save {
  let save = newGame(
    {
      firstName: "Rui",
      lastName: "Teste",
      nationality: "Portugal",
      position: "ST",
      backgroundId: "academy",
      strengthId: "silky",
      flawId: "shy",
      points: { ...emptyPoints(), technique: 5 },
    },
    "cd-elvas",
    5,
  );
  for (let guard = 0; guard < 600; guard++) {
    if (save.phase === "training") {
      save = submitTraining(save, { focus: "technique", intensity: "balanced" });
    } else if (save.phase === "scene") {
      save = submitChoice(save, currentScene(save)?.event.options[0]?.id ?? "");
    } else if (save.phase === "result") save = nextWeek(save);
    else {
      const view = matchView(save);
      const options = view?.moment?.moment.options;
      if (!view?.state.kickedOff) save = submitKickOff(save);
      else if (options?.some((option) => option.shotFrom)) return save;
      else if (options) save = submitMoment(save, options[0].id);
      else save = submitFullTime(save);
    }
  }
  throw new Error("No chance to shoot in a whole career");
}

const goals = (page: Page) =>
  page.evaluate((key) => {
    const { match } = JSON.parse(window.localStorage.getItem(key)!);
    return { goals: match.goals as number, cursor: match.cursor as number };
  }, KEY);

/** Opens the match and waits for the clock to reach the chance. */
async function open(page: Page) {
  await page.addInitScript(
    ([key, value]) => {
      if (!window.localStorage.getItem(key!)) window.localStorage.setItem(key!, value!);
    },
    [KEY, JSON.stringify(atChance())],
  );
  await page.goto("/play");
  await expect(page.getByRole("heading", { name: /′ ·/ })).toBeVisible({ timeout: 40_000 });
  const setting = page.getByRole("checkbox", { name: "Take shots in 3D" });
  test.skip(!(await setting.isVisible()), "No WebGL in this browser");
  return setting;
}

test.describe("a shot in a match", () => {
  test.slow();

  test("is taken in 3D, counts once, and the match goes on", async ({ page }) => {
    await open(page);
    const before = await goals(page);
    const choice = page.getByRole("button", { name: /you take it in 3D/ });
    await choice.click();
    const shot = page.getByRole("dialog");
    const stage = shot.getByRole("application", { name: "The shot" });
    await expect(stage).toBeVisible();
    const results = await new AxeBuilder({ page })
      .include("dialog[open]")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);

    // Changing your mind is free until the ball is struck.
    await shot.getByRole("button", { name: "Back" }).click();
    await expect(shot).toHaveCount(0);
    expect(await goals(page)).toEqual(before);

    await choice.click();
    await shot.getByRole("button", { name: "Shoot" }).click();
    const kept = await goals(page);
    expect(kept.cursor).toBeGreaterThan(before.cursor);
    await expect(shot.getByRole("button", { name: "Back" })).toBeHidden();
    await expect(shot.getByRole("status")).toHaveText(
      /^(Goal!|Saved|Off the post|Off the bar|Wide|Over the bar)$/,
      { timeout: 40_000 },
    );
    const scored = (await shot.getByRole("status").innerText()) === "Goal!";
    expect(kept.goals - before.goals).toBe(scored ? 1 : 0);
    await shot.getByRole("button", { name: "Play on" }).click({ timeout: 40_000 });
    await expect(shot).toHaveCount(0);
    await expect(page.getByText(/Aimed .* · (Safe|Balanced|Risky)/)).toBeVisible();
    expect(await goals(page)).toEqual(kept);
  });

  test("can be rolled for, once or always", async ({ page }) => {
    const setting = await open(page);
    await setting.uncheck();
    await expect(page.getByRole("button", { name: /you take it in 3D/ })).toHaveCount(0);
    await page.reload();
    await expect(setting).not.toBeChecked({ timeout: 40_000 });
    await setting.check();
    await page.getByRole("button", { name: /you take it in 3D/ }).click();
    await page.getByRole("button", { name: "Roll instead" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByText(/d20 \d+ .* against \d+/).last()).toBeVisible();
  });
});
