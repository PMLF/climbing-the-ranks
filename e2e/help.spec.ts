import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { newGame } from "../src/game/game";
import { emptyPoints } from "../src/game/player";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test("how to play is one tap away, and closes again", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "How to play" }).click();
  const help = page.getByRole("dialog", { name: "How to play" });
  await expect(help.getByRole("heading", { name: "Play the big moments" })).toBeVisible();
  for (const gesture of ["Pull back", "Tap", "Swipe"]) {
    await expect(help.getByText(gesture, { exact: true })).toBeVisible();
  }
  expect((await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(help).toBeHidden();
});

const career = () =>
  newGame(
    {
      firstName: "Rui",
      lastName: "Teste",
      nationality: "Portugal",
      position: "CM",
      backgroundId: "academy",
      strengthId: "silky",
      flawId: "shy",
      points: { ...emptyPoints(), vision: 5 },
    },
    "torrense-sc",
    5,
  );

test("a tip explains the first choice, once, without getting in the way", async ({ page }) => {
  // Only where nothing is saved yet: the page is opened again below.
  await page.addInitScript((raw) => {
    const key = "climbing-the-ranks:save";
    if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
  }, JSON.stringify(career()));
  await page.goto("/play");
  const tip = page.getByRole("region", { name: "Tip" });
  const showAll = page.getByRole("button", { name: /skip|show/i }).first();
  if (await showAll.isVisible()) await showAll.click();
  await expect(tip).toContainText("More risk", { timeout: 15_000 });
  expect((await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations).toEqual([]);
  await tip.getByRole("button", { name: "Got it" }).click();
  await expect(tip).toBeHidden();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(tip).toBeHidden();

  await page.goto("/");
  await page.getByRole("button", { name: "How to play" }).click();
  await page.getByRole("button", { name: "Show the tips again" }).click();
  await expect(page.getByText("The tips will come up again.")).toBeVisible();
  await page.goto("/play");
  await expect(tip).toBeVisible({ timeout: 15_000 });
});
