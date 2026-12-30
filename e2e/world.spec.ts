import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { onTheShortlist, seasonOver } from "../src/game/ranking.fixture";
import type { Save } from "../src/game/state";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function open(page: Page, save: Save, path: string) {
  await page.addInitScript((value) => {
    if (!window.localStorage.getItem("climbing-the-ranks:save")) {
      window.localStorage.setItem("climbing-the-ranks:save", value);
    }
  }, JSON.stringify(save));
  await page.goto(path);
}

async function accessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
}

test("the season ends with a place on the shortlist and no word about who won", async ({
  page,
}) => {
  await open(page, seasonOver(), "/season");
  await expect(page.getByText(/In the world: On the shortlist of 30/)).toBeVisible();
  await expect(page.getByText(/in the world in/)).toHaveCount(0);
  await accessible(page);
});

test("the gala names the best player in the world, and the way to the top is complete", async ({
  page,
}) => {
  await open(page, onTheShortlist(), "/play");
  const story = page.getByRole("log", { name: "Your story" });
  await expect(story).toContainText("Thirty names");
  await page.getByRole("button", { name: /Take your family/ }).click();
  const result = story.getByRole("region", { name: /World Player of the Year/ });
  await expect(result.getByRole("listitem").first()).toContainText("(you)");
  await expect(story).toContainText("You are World Player of the Year");
  const prize = page.getByRole("dialog", { name: "World Player of the Year" });
  await prize.getByRole("button", { name: "Continue" }).click();
  await expect(prize).toBeHidden();
  const you = page.getByRole("button", { name: "You", exact: true });
  if (await you.isVisible()) await you.click();
  const me = page.getByRole("region", { name: "Your player" });
  await expect(me).toContainText("1st in the world");
  await expect(
    me.getByRole("listitem").filter({ hasText: "Be named World Player of the Year" }),
  ).toContainText("Done");
  await accessible(page);
});
