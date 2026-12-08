import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function createCareer(page: Page) {
  // A controllable clock, so a 45-second match does not take 45 seconds to test.
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("link", { name: "New career" }).click();
  await page.getByLabel("First name").fill("Rui");
  await page.getByLabel("Last name").fill("Teste");
  await page.getByRole("radio", { name: /Tireless engine/ }).check();
  for (let i = 0; i < 12; i++)
    await page.getByRole("button", { name: "Increase Technique" }).click();
  await page.getByRole("radio", { name: /Portugal/ }).check();
  await page.locator("input[name=club]").first().check({ force: true });
  await page.getByRole("button", { name: "Start my career" }).click();
  await expect(page).toHaveURL(/\/play$/);
}

// A choice reads as what you would do, then the attribute used, then its risk.
const replies = (page: Page) => page.getByRole("button", { name: /(Safe|Balanced|Risky)$/ });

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
    .getByRole("button", { name: /^(Kick off|Skip to .*|Leave the pitch)$/ })
    .or(replies(page));
  for (let step = 0; step < 220 && !(await next.isVisible()); step++) {
    // The button may be replaced as the match moves on, so a missed click is fine.
    if (await actions.first().isVisible()) {
      await actions
        .first()
        .click({ timeout: 2000 })
        .catch(() => undefined);
    } else await page.clock.runFor(1000);
  }
  await next.click();
}

/** Starts the first week and gets to the match card. */
async function toMatchDay(page: Page) {
  await page.getByRole("button", { name: "Start the week" }).click();
  const kickOff = page.getByRole("button", { name: "Kick off" });
  await expect(kickOff.or(replies(page).first()).first()).toBeVisible();
  if (!(await kickOff.isVisible())) await replies(page).first().click();
  return kickOff;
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

test("a match waits for kick-off on its card, then runs and can be paused", async ({ page }) => {
  await createCareer(page);
  await playPreseason(page);
  const kickOff = await toMatchDay(page);
  const card = page.getByRole("region", { name: "Match day" });
  await expect(card).toContainText("v");
  const onPitch = (await card.textContent())?.includes("starting eleven");
  await kickOff.click();
  const clock = page.getByTestId("clock");
  await expect(clock).toHaveText("0′");
  await page.clock.runFor(1000);
  await expect(clock).not.toHaveText("0′");
  // Skipping is only for those who are not on the pitch.
  await expect(page.getByRole("button", { name: /^Skip to/ })).toHaveCount(onPitch ? 0 : 1);
  await page.getByRole("button", { name: "Pause match" }).click();
  await expect(page.getByRole("button", { name: "Resume match" })).toBeVisible();
  await expect(clock).toContainText("paused");
});

test("the training choice shows what it will do", async ({ page }) => {
  await createCareer(page);
  await playPreseason(page);
  await page.locator("label", { hasText: "Heavy" }).click();
  await expect(page.getByText(/injury risk 4%/)).toBeVisible();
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
  const table = page.getByRole("region", { name: "League table" });
  const people = page.getByRole("region", { name: "People you know" });
  const press = (name: string) => page.getByRole("button", { name, exact: true }).click();
  if (isMobile) {
    await expect(me).toBeHidden();
    await press("You");
    await expect(me).toContainText("Rui Teste");
    await press("Club");
    await expect(table).toContainText("Pts");
    await press("People");
    await expect(people).toContainText("your mum");
  } else {
    await expect(me).toContainText("Rui Teste");
    await expect(table).toContainText("Pts");
    await press("People");
    await expect(people).toContainText("your mum");
  }
  await expect(page.getByText("What they want")).toHaveCount(0);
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

test("the family shares the player's last name, and people are introduced", async ({ page }) => {
  await createCareer(page);
  const story = page.getByRole("log", { name: "Your story" });
  await expect(story).toContainText(/Teste, your (mum|dad)/);
  await expect(story).toContainText(/Teste, your (brother|sister)/);
});

test("what follows a decision appears one entry at a time", async ({ page }) => {
  await createCareer(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const entries = page.getByRole("log", { name: "Your story" }).locator("ol > li");
  const before = await entries.count();
  await replies(page).first().click();
  await expect(entries).toHaveCount(before);
  await page.clock.runFor(600);
  await expect(entries).toHaveCount(before + 1);
  await page.clock.runFor(600);
  await expect(entries).toHaveCount(before + 2);
  await expect(replies(page)).toHaveCount(0);
});

test("the score and clock stay in view when a decision appears", async ({ page }) => {
  await createCareer(page);
  await playPreseason(page);
  // Weeks are played until a match asks something of the player.
  const decision = page.getByRole("heading", { name: /′ ·/ });
  const clock = page.getByTestId("clock");
  const actions = page
    .getByRole("button", { name: /^(Start the week|Kick off|Next week|Leave the pitch)$/ })
    .or(replies(page));
  for (let step = 0; step < 300 && !(await decision.isVisible()); step++) {
    if (await actions.first().isVisible()) {
      await actions
        .first()
        .click({ timeout: 2000 })
        .catch(() => undefined);
    } else await page.clock.runFor(1000);
  }
  await expect(decision).toBeVisible();
  await expect(clock).toBeInViewport();
});
