import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readyForCallUp } from "../src/game/national/fixture";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const KEY = "climbing-the-ranks:save";

test("a player is called up and gets to an international", async ({ page }) => {
  await page.addInitScript(
    ([key, value]) => {
      if (!window.localStorage.getItem(key!)) window.localStorage.setItem(key!, value!);
      HTMLCanvasElement.prototype.getContext = () => null;
    },
    [KEY, JSON.stringify(readyForCallUp())],
  );
  await page.goto("/play");
  const story = page.getByRole("log", { name: "Your story" });
  await page.getByRole("button", { name: "Next week" }).click();
  await expect(story).toContainText("You are in the Portugal squad");
  await page.getByRole("button", { name: /ask what he expects/ }).click();
  const card = page.getByRole("region", { name: "Match day" });
  await expect(card).toContainText("Nations Cup");
  await expect(page.locator("header")).toContainText("International break");

  // The country's own page.
  await card.getByRole("button", { name: "Portugal", exact: true }).click();
  const profile = page.getByRole("dialog", { name: "Profile: Portugal" });
  await expect(profile).toContainText("Your country");
  await page.keyboard.press("Escape");

  // Why the player is in the squad. On a phone the panel has its own tab.
  const club = page.getByRole("button", { name: "Club", exact: true });
  if (await club.isVisible()) await club.click();
  await page.getByRole("button", { name: "Country", exact: true }).click();
  const country = page.getByRole("region", { name: "National team" });
  await expect(country).toContainText("With the squad");
  await expect(country).toContainText("A good club");
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);

  // Leaving and coming back finds the same match.
  await page.reload();
  await page.getByRole("button", { name: "Kick off" }).click();
  await expect(page.getByTestId("clock")).toBeVisible();
});
