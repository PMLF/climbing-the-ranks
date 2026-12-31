import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { newGame, weekPreview } from "../src/game/game";
import { loanClubs } from "../src/game/loans";
import { isFullTime, kickOff, prepareMatch } from "../src/game/matchplay";
import { choices, playSeason, startClub, step } from "../src/game/playthrough";
import { seasonFor } from "../src/game/seasonData";
import type { Save } from "../src/game/state";

const KEY = "climbing-the-ranks:save";

async function open(page: Page, save: Save, path = "/play") {
  await page.clock.install();
  await page.addInitScript(
    ([key, value]) => {
      if (!window.localStorage.getItem(key!)) window.localStorage.setItem(key!, value!);
    },
    [KEY, JSON.stringify(save)],
  );
  await page.goto(path);
}

async function noViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations).toEqual([]);
}

/** The player's panel, which is behind a tab on a phone. */
async function showPlayer(page: Page, isMobile: boolean) {
  if (isMobile) await page.getByRole("button", { name: "You", exact: true }).last().click();
}

/** A career in the middle of its first season, before training. */
function midSeason(): Save {
  let save = newGame(choices("CM"), startClub, 5);
  for (let guard = 0; guard < 300; guard++) {
    if (save.phase === "training" && save.week >= 6 && save.injuredUntil < save.week) {
      // The match comes straight after training, with no scene in between.
      if (weekPreview(save).matches.length > 0 && step(save).match) return save;
    }
    save = step(save);
  }
  throw new Error("No week to train in");
}

test("a suspended player reads it before training and watches from the stand", async ({
  page,
  isMobile,
}) => {
  const save = midSeason();
  for (const area of ["domestic", "europe"] as const) save.discipline[area].ban = 3;
  await open(page, save);
  await expect(page.getByText(/You are suspended/).first()).toBeVisible();
  await showPlayer(page, isMobile);
  await expect(page.getByText("Suspended for the next 3 league or cup matches.")).toBeVisible();
  // Only what is inside the page scrolls, never the page itself.
  const [content, window] = await page.evaluate(() => [
    document.documentElement.scrollHeight,
    innerHeight,
  ]);
  expect(content).toBeLessThanOrEqual(window!);
  await noViolations(page);
  if (isMobile) await page.getByRole("button", { name: "Story", exact: true }).last().click();
  await page.getByRole("button", { name: /^(Start the week|Skip the drill)$/ }).click();
  await expect(
    page.getByRole("region", { name: "Match day" }).getByText("Suspended", { exact: true }),
  ).toBeVisible();
});

test("help is hired with what has been saved, and let go again", async ({ page, isMobile }) => {
  const save = midSeason();
  save.savings = 2000;
  await open(page, save);
  await showPlayer(page, isMobile);
  await expect(page.getByText("€2,000", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /Needs €3,600 saved/ })).toBeDisabled();
  await page.getByRole("button", { name: "Hire: A cook" }).click();
  await expect(page.getByRole("button", { name: "Let go: A cook" })).toBeVisible();
  await noViolations(page);
  await page.getByRole("button", { name: "Let go: A cook" }).click();
  await expect(page.getByRole("button", { name: "Hire: A cook" })).toBeVisible();
});

test("a level cup tie goes on to the 120th minute", async ({ page }) => {
  const save = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    .map((seed) => {
      const career = newGame(choices("ST"), startClub, seed);
      const season = seasonFor(career, 40);
      const tie = season.fixtures.find(
        ({ competition, home, away }) =>
          competition === "cup-POR" && [home, away].includes(career.clubId),
      )!;
      career.week = tie.week;
      prepareMatch(career, tie, season, { involvement: "unused", enterMinute: 0 });
      Object.assign(career.match!, { timeline: [], base: { home: 1, away: 1 } });
      kickOff(career);
      return career;
    })
    .find(({ match }) => match!.extra && isFullTime(match!))!;
  await open(page, save);
  const clock = page.getByTestId("clock");
  const seen = new Set<string>();
  await expect(async () => {
    await page.clock.runFor(1000);
    seen.add((await clock.textContent())!);
    expect([...seen].at(-1)).toBe("Full time");
  }).toPass({ intervals: [50], timeout: 60_000 });
  expect([...seen].some((minute) => /^1[01]\d′$/.test(minute))).toBe(true);
  await expect(page.getByText(/There are thirty more to play/)).toBeVisible();
  await noViolations(page);
});

test("a club can let the player go, and the others say what they pay", async ({ page }) => {
  const save = playSeason(newGame(choices("CM"), startClub, 5));
  save.contract = { wage: 300, until: save.startYear + 1 };
  save.stats.appearances = 2;
  for (const key of ["technique", "vision"] as const) save.player.attributes[key] = 1;
  for (const key of ["pace", "strength", "composure"] as const) save.player.attributes[key] = 1;
  await open(page, save, "/season");
  await expect(page.getByText(/have not offered you another/)).toBeVisible();
  await expect(page.getByText(/a week until 20/).first()).toBeVisible();
  await expect(page.getByText(/^Stay/)).toHaveCount(0);
  await noViolations(page);
});

test("a young player goes on loan, and his panel says whose he is", async ({ page, isMobile }) => {
  const save = playSeason(newGame(choices("CM"), startClub, 5));
  save.contract = { wage: 500, until: save.startYear + 3 };
  save.stats.starts = 5;
  save.loanOffers = loanClubs(save, save.clubStates, 18, save.offers);
  await open(page, save, "/season");
  // The whole card is the control.
  await page
    .getByText(/On loan for the season/)
    .first()
    .click();
  await expect(page.getByRole("radio", { name: /On loan for the season/ }).first()).toBeChecked();
  await noViolations(page);
  await page.getByRole("button", { name: "Start next season" }).click();
  await expect(page).toHaveURL(/\/play$/);
  await expect(page.getByText(/on loan for the season\./)).toBeVisible();
  await showPlayer(page, isMobile);
  await expect(page.getByText("On loan from", { exact: true })).toBeVisible();
  await expect(page.getByText(/\(loan\)/)).toBeVisible();
});

test("the panel shows the armband and the prizes of the month", async ({ page, isMobile }) => {
  const save = midSeason();
  save.tags.push("club-captain");
  for (const month of ["August", "October"])
    save.trophies.push({
      season: "2026/27",
      name: `Player of the Month (${month}, Portuguese Second Division)`,
      kind: "individual",
    });
  await open(page, save);
  await showPlayer(page, isMobile);
  const player = page.getByRole("region", { name: "Your player" });
  await expect(player.getByRole("heading", { name: "Armband" })).toBeVisible();
  await expect(player.getByText("Captain", { exact: true })).toBeVisible();
  await expect(player.getByText("Player of the Month, 2 times")).toBeVisible();
  await noViolations(page);
});

test("a boy at a big club is asked for on loan, and picks a number where he goes", async ({
  page,
  isMobile,
}) => {
  let save = newGame(choices("CM"), "sport-lisbonera", 5);
  while (save.phase !== "training") save = step(save);
  await open(page, save);
  const bid = page.getByRole("region", { name: /, on loan until the summer$/ });
  await expect(bid).toBeVisible();
  await expect(bid.getByText("Regular")).toBeVisible();
  await expect(
    page.getByRole("region", { name: /, if you stay$/ }).getByText("None", { exact: true }),
  ).toBeVisible();
  await noViolations(page);
  await page.getByRole("button", { name: "Go on loan" }).click();
  await expect(page.getByText(/on loan until the summer\./)).toBeVisible();
  const numbers = page.getByRole("radio", { name: /^Number / });
  await expect(numbers).toHaveCount(3);
  await numbers.last().check();
  await noViolations(page);
  const take = page.getByRole("button", { name: /^Take number / });
  const number = (await take.textContent())!.replace("Take number ", "");
  await take.click();
  await expect(take).toHaveCount(0);
  await showPlayer(page, isMobile);
  const me = page.getByRole("region", { name: "Your player" });
  await expect(me.getByRole("img", { name: `, number ${number}` })).toBeVisible();
  await expect(page.getByText("On loan from", { exact: true })).toBeVisible();
});

test("whoever turns a loan down trains with his club, outside the squad", async ({ page }) => {
  let save = newGame(choices("CM"), "sport-lisbonera", 5);
  while (save.phase !== "training") save = step(save);
  await open(page, save);
  await page.getByRole("button", { name: "Stay", exact: true }).click();
  await expect(page.getByRole("button", { name: "Go on loan" })).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /^(Go to training|Start the week)$/ }),
  ).toBeVisible();
});
