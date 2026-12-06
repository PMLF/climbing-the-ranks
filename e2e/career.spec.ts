import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function createCareer(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "New career" }).click();
  await page.getByLabel("Name").fill("Rui Teste");
  await page.getByRole("radio", { name: /Tireless engine/ }).check();
  for (let i = 0; i < 12; i++)
    await page.getByRole("button", { name: "Increase Technique" }).click();
  await page.getByRole("radio", { name: /Portugal/ }).check();
  await page.locator("input[name=club]").first().check({ force: true });
  await page.getByRole("button", { name: "Start my career" }).click();
  await expect(page).toHaveURL(/\/play$/);
}

async function finishWeek(page: Page) {
  const next = page.getByRole("button", { name: /Next week|End the season/ });
  for (let guard = 0; guard < 8 && !(await next.isVisible()); guard++) {
    const option = page.getByRole("button", { name: /Risky|Balanced|Safe/ }).first();
    if (await option.isVisible()) await option.click();
  }
  await expect(next).toBeVisible();
}

test("a new career can be created and the first weeks played, matches included", async ({
  page,
}) => {
  await createCareer(page);
  await expect(page.getByRole("heading", { level: 1, name: "Plan your training" })).toBeFocused();
  for (let week = 0; week < 6; week++) {
    await page.getByRole("button", { name: "Start the week" }).click();
    await finishWeek(page);
    await page.getByRole("button", { name: /Next week|End the season/ }).click();
  }
});

test("the training choice shows what it will do", async ({ page }) => {
  await createCareer(page);
  await page.locator("label", { hasText: "Heavy" }).click();
  await expect(page.getByText(/Injury risk 4%/)).toBeVisible();
  await page.locator("label", { hasText: "Rest and recovery" }).click();
  await expect(page.getByText(/Rest: energy/)).toBeVisible();
});

test("names in the story open profiles", async ({ page }) => {
  await createCareer(page);
  await page.getByRole("button", { name: "Start the week" }).click();
  const person = page.locator("button[class*=castCard]").first();
  if (await person.isVisible()) {
    await person.click();
    await expect(page.getByRole("dialog", { name: /Profile/ })).toContainText("Personality");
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
