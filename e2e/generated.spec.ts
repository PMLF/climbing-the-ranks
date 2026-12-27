import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** The model is replaced by fixed answers, so no key or service is needed. */
const option = (label: string, risk: string) => ({
  label,
  say: `${label}, boss.`,
  risk,
  attribute: "composure",
});

const scene = {
  title: "A word after training",
  mainRole: "coach",
  lines: [{ who: "coach", text: "Can you play on the left, {player}?" }],
  options: [option("Say yes", "safe"), option("Ask why", "balanced"), option("Refuse", "risky")],
  open: true,
};

const outcome = {
  lines: [{ who: "coach", text: "Good. That is what I wanted to hear." }],
  next: null,
  summary: "The coach is trying you on the left.",
  consequences: { relationships: [], morale: "same", reputation: "same", injuryWeeks: 0 },
};

async function fakeModel(page: Page, { failFirst = false } = {}) {
  let failed = !failFirst;
  await page.route("**/api/story", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { available: true } });
    const { step } = route.request().postDataJSON() as { step: string };
    if (!failed) {
      failed = true;
      return route.fulfill({ status: 429, json: { error: "The limit was reached." } });
    }
    const answer =
      step === "scene"
        ? scene
        : step === "judge"
          ? { risk: "balanced", attribute: "charisma" }
          : outcome;
    return route.fulfill({ json: { answer } });
  });
}

async function toGeneratedScene(page: Page) {
  await page.addInitScript(() => {
    crypto.getRandomValues = <T extends ArrayBufferView | null>(array: T): T => {
      if (array instanceof Uint32Array) array[0] = 5;
      return array;
    };
  });
  await page.goto("/new");
  await page.getByLabel("First name").fill("Rui");
  await page.getByLabel("Last name").fill("Teste");
  for (let i = 0; i < 12; i++)
    await page.getByRole("button", { name: "Increase Technique" }).click();
  await page.getByRole("radio", { name: /Portugal/ }).check();
  await page.locator("input[name=club]").first().check({ force: true });
  await page
    .getByRole("radio", { name: /^Number / })
    .nth(1)
    .check();
  await page.getByRole("radio", { name: /Written as you play/ }).check();
  await page.getByRole("button", { name: "Start my career" }).click();
  await expect(page).toHaveURL(/\/play$/);
  for (let chapter = 0; chapter < 6; chapter++) {
    await page
      .getByRole("button", { name: /(Safe|Balanced|Risky)$/ })
      .first()
      .click();
  }
  await page.getByRole("button", { name: /^(Start the week|Skip the drill)$/ }).click();
}

test("a generated scene can be answered in your own words", async ({ page }) => {
  await fakeModel(page);
  await toGeneratedScene(page);
  const story = page.getByRole("log", { name: "Your story" });
  await expect(story).toContainText("Can you play on the left, Rui?");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
  await page.getByLabel("Or say it your way").fill("Only if I keep my place in the middle.");
  await page.getByRole("button", { name: "Say it" }).click();
  await expect(story).toContainText("Only if I keep my place in the middle.");
  await expect(story).toContainText("That is what I wanted to hear.");
});

test("a model that fails can be tried again", async ({ page }) => {
  await fakeModel(page, { failFirst: true });
  await toGeneratedScene(page);
  await expect(page.getByRole("alert").filter({ hasText: "limit" })).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: /Say yes/ })).toBeVisible();
});
