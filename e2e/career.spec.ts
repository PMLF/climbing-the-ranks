import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  currentScene,
  newGame,
  nextWeek,
  submitChoice,
  submitFullTime,
  submitKickOff,
  submitMoment,
  submitTraining,
} from "../src/game/game";
import { matchView } from "../src/game/matchplay";
import type { StoryEvent } from "../src/game/events";
import { OPENING_SCENES } from "../src/game/openings";
import { DRESSING_ROOM, MANAGER } from "../src/game/openings/club";
import { HOME } from "../src/game/openings/home";
import { RETURNING } from "../src/game/preseason";
import { emptyPoints } from "../src/game/player";
import { holderKey } from "../src/game/staff";
import type { Save } from "../src/game/state";
import { ensurePeople } from "../src/game/story";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** A career at the end of its first season, played by the game itself. */
function finishedSeason(): Save {
  let save = newGame(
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
  for (let guard = 0; save.phase !== "done" && guard < 600; guard++) {
    if (save.phase === "training") {
      save = submitTraining(save, { intensity: "balanced" });
    } else if (save.phase === "scene") {
      save = submitChoice(save, currentScene(save)?.event.options[0]?.id ?? "");
    } else if (save.phase === "result") save = nextWeek(save);
    else {
      const view = matchView(save);
      if (!view?.state.kickedOff) save = submitKickOff(save);
      else if (view.moment) save = submitMoment(save, view.moment.moment.options[0].id);
      else save = submitFullTime(save);
    }
  }
  return save;
}

async function createCareer(page: Page) {
  // A controllable clock, so a 45-second match does not take 45 seconds to test.
  await page.clock.install();
  // The same career every run: a random one can leave the player injured for weeks.
  await page.addInitScript(() => {
    crypto.getRandomValues = <T extends ArrayBufferView | null>(array: T): T => {
      if (array instanceof Uint32Array) array[0] = 5;
      return array;
    };
  });
  // Without 3D whole weeks are rolled for; playing the moments is tested in match-moments.
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/");
  await page.getByRole("link", { name: "New career" }).click();
  await page.getByLabel("First name").fill("Rui");
  await page.getByLabel("Last name").fill("Teste");
  await page.getByRole("radio", { name: /Tireless engine/ }).check();
  for (let i = 0; i < 12; i++)
    await page.getByRole("button", { name: "Increase Technique" }).click();
  await page.getByRole("radio", { name: /Portugal/ }).check();
  await page.locator("input[name=club]").first().check({ force: true });
  await page
    .getByRole("radio", { name: /^Number / })
    .nth(1)
    .check();
  await page.getByRole("button", { name: "Start my career" }).click();
  await expect(page).toHaveURL(/\/play$/);
}

// A choice reads as what you would do, then the attribute used, then its risk.
const replies = (page: Page) => page.getByRole("button", { name: /(Safe|Balanced|Risky)$/ });

/** Waits for one of these scenes: which one it is changes from career to career. */
async function expectOneOf(story: Locator, scenes: readonly StoryEvent[]) {
  const told = async () => {
    const text = (await story.textContent()) ?? "";
    return scenes.some(({ title }) => text.includes(title));
  };
  await expect.poll(told).toBe(true);
}

/** Answers every pre-season chapter, ending at the first week's training. */
async function playPreseason(page: Page) {
  const story = page.getByRole("log", { name: "Your story" });
  for (let chapter = 1; chapter <= 6; chapter++) {
    await replies(page).first().click();
    await expect(story.getByRole("img", { name: /^d20/ })).toHaveCount(chapter);
  }
  await expect(
    page.getByRole("button", { name: /^(Start the week|Skip the drill)$/ }),
  ).toBeVisible();
}

/** Plays from the training plan to the end of the week, match included. */
async function playWeek(page: Page) {
  await page.getByRole("button", { name: /^(Start the week|Skip the drill)$/ }).click();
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

/** Plays on until a match card is waiting for kick-off. */
async function toMatchDay(page: Page) {
  const kickOff = page.getByRole("button", { name: "Kick off" });
  const actions = page
    .getByRole("button", { name: /^(Start the week|Skip the drill|Next week)$/ })
    .or(replies(page));
  for (let step = 0; step < 40 && !(await kickOff.isVisible()); step++) {
    await actions
      .first()
      .click({ timeout: 2000 })
      .catch(() => undefined);
  }
  await expect(kickOff).toBeVisible();
  return kickOff;
}

// Whole weeks are played here, which takes longer than a page check.
test.describe.configure({ timeout: 90_000 });

test("pre-season introduces people before the first match", async ({ page }) => {
  await createCareer(page);
  const story = page.getByRole("log", { name: "Your story" });
  // It begins at home, however it begins.
  await expect(story).toContainText(/You are 17/);
  await expectOneOf(story, HOME);
  await expect(page.getByRole("heading", { name: "What do you do?" })).toBeFocused();
  await playPreseason(page);
  await expectOneOf(story, MANAGER);
  await expectOneOf(story, DRESSING_ROOM);
});

test("weeks can be played, matches included, and the story keeps growing", async ({ page }) => {
  await createCareer(page);
  await playPreseason(page);
  // A district season starts a few weeks after the others.
  const finished = page.getByRole("region", { name: /^Full time/ }).first();
  for (let week = 0; week < 7 && !(await finished.isVisible()); week++) await playWeek(page);
  await expect(finished).toBeVisible();
  await playWeek(page);
});

test("a match waits for kick-off on its card, then runs and can be paused", async ({ page }) => {
  await createCareer(page);
  await playPreseason(page);
  const kickOff = await toMatchDay(page);
  const card = page.getByRole("region", { name: "Match day" });
  await expect(card).toContainText("v");
  const onPitch = (await card.textContent())?.includes("Starting eleven");
  await kickOff.click();
  const clock = page.getByTestId("clock");
  await expect(clock).toHaveText("0′");
  await page.clock.runFor(1000);
  await expect(clock).not.toHaveText("0′");
  // Skipping is only for those who are not on the pitch.
  await expect(page.getByRole("button", { name: /^Skip to/ })).toHaveCount(onPitch ? 0 : 1);
  const paused = page.getByText("Paused", { exact: true });
  await expect(paused).toBeHidden();
  const pause = page.getByRole("button", { name: "Pause match" });
  const before = await pause.boundingBox();
  await pause.click();
  await expect(paused).toBeVisible();
  // Pausing moves nothing.
  expect(await page.getByRole("button", { name: "Resume match" }).boundingBox()).toEqual(before);
  await expect(page.getByRole("button", { name: "Resume match" })).toBeVisible();
});

test("the training choice shows what it will do", async ({ page }) => {
  await createCareer(page);
  await playPreseason(page);
  // The coach decides what; the player only how hard.
  await expect(page.getByRole("heading", { name: /^Training: / })).toBeVisible();
  await expect(page.getByText(/your manager: “.+”/i)).toBeVisible();
  await page.locator("label", { hasText: "Heavy" }).click();
  await expect(page.getByText(/Injury risk 4%/)).toBeVisible();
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
  await expect(
    page.getByRole("button", { name: /^(Start the week|Skip the drill)$/ }),
  ).toBeVisible();
  await expectOneOf(page.getByRole("log", { name: "Your story" }), DRESSING_ROOM);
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
    .getByRole("button", {
      name: /^(Start the week|Skip the drill|Kick off|Next week|Leave the pitch)$/,
    })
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

test("a finished season leads into the next one", async ({ page }) => {
  const save = finishedSeason();
  await page.addInitScript((value) => {
    if (!window.localStorage.getItem("climbing-the-ranks:save")) {
      window.localStorage.setItem("climbing-the-ranks:save", value);
    }
  }, JSON.stringify(save));
  await page.goto("/season");
  await expect(page.getByRole("group", { name: "Where do you play next season?" })).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
  await page.getByRole("button", { name: "Start next season" }).click();
  await expect(page).toHaveURL(/\/play$/);
  const story = page.getByRole("log", { name: "Your story" });
  await expect(replies(page).first()).toBeVisible();
  // Someone leaving gets a goodbye before pre-season starts.
  const titles = [...OPENING_SCENES, ...RETURNING].map(({ title }) => title);
  const started = async () => {
    const text = (await story.textContent()) ?? "";
    return titles.some((title) => text.includes(title));
  };
  if (!(await started())) await replies(page).first().click();
  await expect.poll(started).toBe(true);
});

/** A career in January, on the morning a team-mate says goodbye. */
function goodbyeDay(): Save {
  const save = newGame(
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
  ensurePeople(save, ["friend", "coach"]);
  save.preseason = null;
  save.scene = null;
  save.phase = "training";
  save.week = 21;
  const key = holderKey(save, "friend");
  save.departures = [{ key, role: "friend", reason: "choice", week: 21 }];
  return submitTraining(save, { intensity: "balanced" });
}

test("a team-mate says goodbye, and a card shows where they are going", async ({ page }) => {
  const save = goodbyeDay();
  await page.addInitScript((value) => {
    window.localStorage.setItem("climbing-the-ranks:save", value);
  }, JSON.stringify(save));
  await page.goto("/play");
  const story = page.getByRole("log", { name: "Your story" });
  // There are several ways to say goodbye. The safe answer comes first and lets him go.
  await expect(story).toContainText(/A goodbye|One last lift|Boots on the bench/);
  await page
    .getByRole("button", { name: /Wish him well|Tell him to keep driving|Take the plant/ })
    .click();
  const card = story.locator("[class*=transfer]").first();
  await expect(card).toContainText("Your team-mate");
  await expect(card).toContainText("joins");
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
  // Both names open profiles.
  await card.getByRole("button").last().click();
  await expect(page.getByRole("dialog", { name: /Profile/ })).toBeVisible();
});

test("the manager gives the free kicks to a player who has earned them", async ({ page }) => {
  const save = goodbyeDay();
  save.departures = [];
  save.scene = null;
  save.phase = "result";
  save.takers = { ...save.takers, penalties: "second", freeKicks: "second", starts: 30, since: 5 };
  save.relationships[holderKey(save, "coach")] = 40;
  save.player.attributes.technique = 20;
  await page.addInitScript(
    (value) => {
      if (!window.localStorage.getItem("climbing-the-ranks:save")) {
        window.localStorage.setItem("climbing-the-ranks:save", value);
      }
    },
    JSON.stringify(nextWeek(save)),
  );
  await page.goto("/play");
  await expect(page.getByRole("log", { name: "Your story" })).toContainText(
    "Free kicks: first choice",
  );
  const me = page.getByRole("region", { name: "Your player" });
  if (!(await me.isVisible())) await page.getByRole("button", { name: "You", exact: true }).click();
  await expect(me).toContainText("Set pieces");
  await expect(me.getByRole("definition").filter({ hasText: "First choice" })).toHaveCount(1);
  // What is missing for the other one is there to read.
  await expect(me).toContainText("Needs better composure");
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
});

test("deleting a career asks in the game's own pop-up", async ({ page }) => {
  await createCareer(page);
  await page.getByRole("link", { name: "Menu" }).click();
  await page.getByRole("button", { name: "Delete save" }).click();
  const popup = page.getByRole("dialog", { name: "Delete your career" });
  await expect(popup).toBeVisible();
  await popup.getByRole("button", { name: "Keep it" }).click();
  await expect(popup).toBeHidden();
  await expect(page.getByRole("link", { name: /Continue/ })).toBeVisible();
});

test("on a phone the place in the league is always there, and opens the table", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "A wide screen shows the table itself");
  await createCareer(page);
  // Nobody has a place before the first match.
  const place = page.getByRole("button", { name: /^Table of the|Open the table$/ });
  await expect(place).toHaveText(/^Table/);
  await playPreseason(page);
  for (let week = 0; week < 8 && !/^\d/.test(await place.innerText()); week++) await playWeek(page);
  await expect(place).toHaveText(/^\d+(st|nd|rd|th).*of \d+/);
  const shown = parseInt(await place.innerText());
  await place.click();
  const mine = page.getByRole("row", { name: /\(your team\)/ });
  await expect(mine).toBeVisible();
  expect(parseInt(await mine.innerText())).toBe(shown);
  await expect(page.getByRole("button", { name: "Club" })).toHaveAttribute("aria-pressed", "true");
});
