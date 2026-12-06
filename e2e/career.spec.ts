import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function createCareer(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "New career" }).click();
  await page.getByLabel("Name").fill("Rui Teste");
  await page.getByRole("radio", { name: /Tireless engine/ }).check();
  for (let i = 0; i < 12; i++)
    await page.getByRole("button", { name: "Increase Technique" }).click();
  await page
    .getByRole("radio", { name: /second division/ })
    .first()
    .check();
  await page.getByRole("button", { name: "Start my career" }).click();
  await expect(page).toHaveURL(/\/play$/);
}

test("a new career can be created and the first weeks played", async ({ page }) => {
  await createCareer(page);
  await expect(page.getByRole("heading", { level: 1, name: "This week" })).toBeFocused();
  await page.getByRole("button", { name: "Start the week" }).click();

  // Either a scene with choices or the result of a quiet week.
  for (let week = 0; week < 6; week++) {
    const risky = page.getByRole("button", { name: /Risky/ }).first();
    if (await risky.isVisible()) await risky.click();
    await expect(page.getByRole("button", { name: /Next week|End the season/ })).toBeVisible();
    await page.getByRole("button", { name: /Next week|End the season/ }).click();
    await page.getByRole("button", { name: "Start the week" }).click();
  }
});

test("the panels open, show the player, and have no accessibility violations", async ({ page }) => {
  await createCareer(page);
  await page.getByRole("button", { name: "Me", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Your player" })).toContainText("Rui Teste");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "League", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Pts");
});

test("a career survives reloading the page", async ({ page }) => {
  await createCareer(page);
  await page.getByRole("button", { name: "Start the week" }).click();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveText("No career found");
  await expect(page.getByText("Week 1 of 40")).toBeVisible();
});

test("the screens work on a phone without sideways scrolling", async ({ page }) => {
  await createCareer(page);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
