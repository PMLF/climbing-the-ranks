import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { newGame } from "../src/game/game";
import { choices, playSeason, step } from "../src/game/playthrough";
import type { Save } from "../src/game/state";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const CLUB = "bombarral-escolar-sc";

const store = (save: Save) => [JSON.stringify(save)] as const;
const put = ([value]: readonly [string]) =>
  window.localStorage.setItem("climbing-the-ranks:save", value);

test("a career in a district has its own league and place", async ({ page, isMobile }) => {
  let save = newGame(choices("CM"), CLUB, 4);
  while (save.week < 12) save = step(save);
  await page.addInitScript(put, store(save));
  await page.goto("/play");
  if (isMobile) {
    const place = page.getByRole("button", { name: /in the Leiria District League/ });
    await expect(place).toContainText("of 16");
    await place.click();
  }
  const table = page.getByRole("region", { name: "League table" });
  await expect(table).toContainText("Leiria District League");
  await expect(table.getByRole("row")).toHaveCount(17);
  await expect(table).toContainText("Bombarral");
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
  await table.getByRole("button", { name: /Bombarral/ }).click();
  await expect(page.getByRole("dialog")).toContainText("of 16 in the league");
});

test("the season of a district club ends with offers that say which league they are from", async ({
  page,
}) => {
  await page.addInitScript(put, store(playSeason(newGame(choices("CM"), CLUB, 4))));
  await page.goto("/season");
  await expect(page.getByText(/Leiria District League/).first()).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
});
