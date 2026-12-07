import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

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

const replies = (page: Page) => page.getByRole("button", { name: /^\W*(Safe|Balanced|Risky)/ });

/** Answers every pre-season chapter, ending at the first week's training. */
async function playPreseason(page: Page) {
  const story = page.getByRole("log", { name: "Your story" });
  for (let chapter = 1; chapter <= 6; chapter++) {
    await replies(page).first().click();
    await expect(story.getByText(/^d20/)).toHaveCount(chapter);
  }
  await expect(page.getByRole("button", { name: "Start the week" })).toBeVisible();
}

/** Plays from the training plan to the end of the week, match included. */
async function playWeek(page: Page) {
  await page.getByRole("button", { name: "Start the week" }).click();
  const next = page.getByRole("button", { name: /Next week|End the season/ });
  const actions = page
    .getByRole("button", { name: /^(Kick off|Skip ahead|Leave the pitch)$/ })
    .or(replies(page));
  for (let step = 0; step < 20 && !(await next.isVisible()); step++) {
    await expect(next.or(actions.first()).first()).toBeVisible({ timeout: 15_000 });
    if (await next.isVisible()) break;
    // The button may be replaced as the match moves on, so a missed click is fine.
    await actions
      .first()
      .click({ timeout: 2000 })
      .catch(() => undefined);
  }
  await next.click();
}

// Whole weeks are played here, which takes longer than a page check.
test.describe.configure({ timeout: 90_000 });

test("pre-season introduces people before the first match", async ({ page }) => {
  await createCareer(page);
  const story = page.getByRole("log", { name: "Your story" });
  await expect(story).toContainText("The night before you leave");
  await expect(page.getByRole("heading", { name: "What do you do?" })).toBeFocused();
  await playPreseason(page);
  await expect(story).toContainText("The manager's office");
  await expect(story).toContainText("The dressing room");
});

test("weeks can be played, matches included, and the story keeps growing", async ({ page }) => {
  await createCareer(page);
  await playPreseason(page);
  for (let week = 0; week < 3; week++) await playWeek(page);
  await expect(page.getByRole("log", { name: "Your story" })).toContainText("Full time");
});

test("a match waits for kick-off, then the clock runs and can be paused", async ({ page }) => {
  await createCareer(page);
  await playPreseason(page);
  await page.getByRole("button", { name: "Start the week" }).click();
  const kickOff = page.getByRole("button", { name: "Kick off" });
  if (!(await kickOff.isVisible())) await replies(page).first().click();
  await expect(page.getByRole("heading", { name: "Match day" })).toBeVisible();
  await kickOff.click();
  const clock = page.locator("[class*=clock]");
  await expect(clock).toHaveText(/[1-9]′/, { timeout: 5000 });
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(clock).toContainText("paused");
});

test("the training choice shows what it will do", async ({ page }) => {
  await createCareer(page);
  await playPreseason(page);
  await page.locator("label", { hasText: "Heavy" }).click();
  await expect(page.getByText(/Injury risk 4%/)).toBeVisible();
  await page.locator("label", { hasText: "Rest and recovery" }).click();
  await expect(page.getByText(/Rest: energy/)).toBeVisible();
});

test("names in the story open profiles", async ({ page }) => {
  await createCareer(page);
  await playPreseason(page);
  const story = page.getByRole("log", { name: "Your story" });
  await story.locator("button[class*=linkButton]").last().click();
  await expect(page.getByRole("dialog", { name: /Profile/ })).toBeVisible();
});

test("the information around the story is there on every screen size", async ({
  page,
  isMobile,
}) => {
  await createCareer(page);
  const me = page.getByRole("region", { name: "Your player" });
  const club = page.getByRole("region", { name: "Club and competitions" });
  if (isMobile) {
    await expect(me).toBeHidden();
    await page.getByRole("button", { name: "Me", exact: true }).click();
    await expect(me).toContainText("Rui Teste");
    await page.getByRole("button", { name: "Club", exact: true }).click();
    await expect(club).toContainText("Pts");
  } else {
    await expect(me).toContainText("Rui Teste");
    await expect(club).toContainText("Pts");
    await expect(page.getByRole("region", { name: "People you know" })).toBeVisible();
  }
});

test("the play screen has no accessibility violations", async ({ page }) => {
  await createCareer(page);
  const check = async () => {
    const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(results.violations).toEqual([]);
  };
  await check();
  await playPreseason(page);
  await check();
});

test("a career survives reloading the page", async ({ page }) => {
  await createCareer(page);
  await playPreseason(page);
  await page.reload();
  await expect(page.getByRole("button", { name: "Start the week" })).toBeVisible();
  await expect(page.getByRole("log", { name: "Your story" })).toContainText("The dressing room");
});

test("the screen fits without sideways scrolling", async ({ page }) => {
  await createCareer(page);
  await page.setViewportSize({ width: 320, height: 640 });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  await expect(replies(page).first()).toBeInViewport();
});
