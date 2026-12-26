import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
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
import { kickOff, matchView, playMoment, prepareMatch } from "../src/game/matchplay";
import { practicePlay } from "../src/game/pitch/generate";
import { emptyPoints, type Position } from "../src/game/player";
import { choices, startClub } from "../src/game/playthrough";
import { createRng } from "../src/game/rng";
import { seasonFor } from "../src/game/seasonData";
import type { Save } from "../src/game/state";

const KEY = "climbing-the-ranks:save";

// Drawing in software, as test machines do, is slow: a smaller picture is drawn faster, and on a
// bad day a whole play still takes its time.
test.beforeEach(async ({ page, isMobile }) => {
  test.setTimeout(180_000);
  if (!isMobile) await page.setViewportSize({ width: 800, height: 600 });
});

/** A career played until a moment with this choice comes in the middle of a match. */
function atMoment(position: Position, optionId: string): Save {
  let save = newGame(
    {
      firstName: "Rui",
      lastName: "Teste",
      nationality: "Portugal",
      position,
      backgroundId: "academy",
      strengthId: "silky",
      flawId: "shy",
      points: { ...emptyPoints(), technique: 5 },
    },
    "torrense-sc",
    5,
  );
  // Penalties are only for whoever takes them.
  if (optionId === "side-foot") save.takers.penalties = "first";
  for (let guard = 0; guard < 600; guard++) {
    if (save.phase === "training") {
      save = submitTraining(save, { focus: "technique", intensity: "balanced" });
    } else if (save.phase === "scene") {
      save = submitChoice(save, currentScene(save)?.event.options[0]?.id ?? "");
    } else if (save.phase === "result") save = nextWeek(save);
    else {
      const view = matchView(save);
      const options = view?.moment?.moment.options;
      if (!view?.state.kickedOff) save = submitKickOff(save);
      else if (options?.some((option) => option.id === optionId)) return save;
      else if (options) save = submitMoment(save, options[0].id);
      else save = submitFullTime(save);
    }
  }
  throw new Error("No such moment in a whole career");
}

const goals = (page: Page) =>
  page.evaluate((key) => {
    const { match } = JSON.parse(window.localStorage.getItem(key)!);
    return { goals: match.goals as number, cursor: match.cursor as number };
  }, KEY);

/** Opens the match and waits for the clock to reach the moment. */
async function open(page: Page, save: Save) {
  await page.addInitScript(
    ([key, value]) => {
      if (!window.localStorage.getItem(key!)) window.localStorage.setItem(key!, value!);
    },
    [KEY, JSON.stringify(save)],
  );
  await page.goto("/play");
  await expect(page.getByRole("heading", { name: /′ ·/ })).toBeVisible({ timeout: 90_000 });
  const setting = page.getByRole("checkbox", { name: "Play key moments in 3D" });
  test.skip(!(await setting.isVisible()), "No WebGL in this browser");
  return setting;
}

test.describe("a shot in a match", () => {
  test("is taken in 3D, counts once, and the match goes on", async ({ page }) => {
    await open(page, atMoment("ST", "side-foot"));
    const before = await goals(page);
    const choice = page.getByRole("button", { name: /you play it in 3D/ });
    await choice.click();
    const shot = page.getByRole("dialog");
    const stage = shot.getByRole("application", { name: "The shot" });
    await expect(stage).toBeVisible();
    const results = await new AxeBuilder({ page })
      .include("dialog[open]")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);

    // Changing your mind is free until the ball is struck.
    await shot.getByRole("button", { name: "Back" }).click();
    await expect(shot).toHaveCount(0);
    expect(await goals(page)).toEqual(before);

    await choice.click();
    await shot.getByRole("button", { name: "Shoot" }).click();
    const kept = await goals(page);
    expect(kept.cursor).toBeGreaterThan(before.cursor);
    await expect(shot.getByRole("button", { name: "Back" })).toBeHidden();
    await expect(shot.getByRole("status")).toHaveText(
      /^(Goal!|Saved|Off the post|Off the bar|Wide|Over the bar)$/,
      { timeout: 90_000 },
    );
    const scored = (await shot.getByRole("status").innerText()) === "Goal!";
    expect(kept.goals - before.goals).toBe(scored ? 1 : 0);
    await shot.getByRole("button", { name: "Play on" }).click({ timeout: 90_000 });
    await expect(shot).toHaveCount(0);
    await expect(page.getByText(/Aimed .* · (Safe|Balanced|Risky)/)).toBeVisible();
    expect(await goals(page)).toEqual(kept);
  });

  test("can be rolled for, once or always", async ({ page }) => {
    const setting = await open(page, atMoment("ST", "side-foot"));
    await setting.uncheck();
    await expect(page.getByRole("button", { name: /you play it in 3D/ })).toHaveCount(0);
    await page.reload();
    await expect(setting).not.toBeChecked({ timeout: 90_000 });
    await setting.check();
    await page.getByRole("button", { name: /you play it in 3D/ }).click();
    // All of a penalty is played, so rolling means choosing one of three ways.
    await expect(page.getByRole("button", { name: "Roll instead" })).toHaveCount(0);
    await page.getByRole("button", { name: "Back" }).click();
    await setting.uncheck();
    await page.getByRole("button", { name: /Side-foot it low/ }).click();
    await expect(page.getByText(/d20 \d+ .* against \d+/).last()).toBeVisible();
  });
});

const SLIDE = /sliding tackle.*you play it in 3D/;

test("a tackle in a match is timed with one key, and counts", async ({ page }) => {
  await open(page, atMoment("CB", "slide"));
  const before = await goals(page);
  await page.getByRole("button", { name: SLIDE }).click();
  const tackle = page.getByRole("dialog");
  const stage = tackle.getByRole("application", { name: "The tackle" });
  await stage.focus();
  await page.keyboard.press("Space");
  await expect(tackle.getByRole("button", { name: "Tackle", exact: true })).toBeVisible();
  await expect(tackle.getByRole("button", { name: "Back" })).toBeHidden();
  await page.keyboard.press("Space");
  expect((await goals(page)).cursor).toBeGreaterThan(before.cursor);
  await expect(tackle.getByRole("status")).toHaveText(/^(Ball won!|Loose ball|Foul)$/, {
    timeout: 90_000,
  });
  await tackle.getByRole("button", { name: "Play on" }).click({ timeout: 90_000 });
  await expect(page.getByText(/Sliding tackle · (Ball won|Loose ball|Foul)/)).toBeVisible();
});

test("a tackle left unmade lets the forward through", async ({ page }) => {
  await open(page, atMoment("CB", "slide"));
  await page.getByRole("button", { name: SLIDE }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText(/Sliding tackle · You were beaten/)).toBeVisible();
});

test("the tackle can be practised, and has no accessibility, console or CSP problems", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  await page.goto("/tackle");
  const stage = page.getByRole("application", { name: "The tackle" });
  const missing = page.getByText("needs 3D graphics");
  await expect(stage.or(missing)).toBeVisible();
  test.skip(await missing.isVisible(), "No WebGL in this browser");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("status")).toHaveText("He is past you", { timeout: 90_000 });
  await page.getByRole("button", { name: "Again" }).click({ timeout: 90_000 });
  await expect(page.getByText("0 won from 1")).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
  expect(problems).toEqual([]);
});

test("a save in a match counts, and leaving does not give a second look", async ({ page }) => {
  await open(page, atMoment("GK", "set-dive"));
  const before = await goals(page);
  await page
    .getByRole("button", { name: /you play it in 3D/ })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("application", { name: "The save" }).focus();
  await page.keyboard.press("Space");
  await expect(dialog.getByRole("button", { name: "Dive", exact: true })).toBeVisible();
  // Kept as a goal from the start, until there is a dive.
  expect((await goals(page)).cursor).toBeGreaterThan(before.cursor);
  await page.keyboard.press("Space");
  await expect(dialog.getByRole("status")).toHaveText(/^(Saved!|Goal)$/, { timeout: 90_000 });
  const words = await dialog.getByRole("status").textContent();
  await dialog.getByRole("button", { name: "Play on" }).click({ timeout: 90_000 });
  const note = words === "Saved!" ? "Saved" : "They scored";
  await expect(page.getByText(`Facing a shot · ${note}`)).toBeVisible();
});

test("saves can be practised, and have no accessibility, console or CSP problems", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  await page.goto("/save");
  const stage = page.getByRole("application", { name: "The save" });
  const missing = page.getByText("needs 3D graphics");
  await expect(stage.or(missing)).toBeVisible();
  test.skip(await missing.isVisible(), "No WebGL in this browser");
  await page.getByRole("button", { name: "Start" }).click();
  await stage.click({ position: { x: 80, y: 120 } });
  await expect(page.getByRole("status")).toHaveText(/^(Saved!|Goal)$/, { timeout: 90_000 });
  await page.getByRole("button", { name: "Again" }).click({ timeout: 90_000 });
  await expect(page.getByText(/^[01] saved from 1$/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
  expect(problems).toEqual([]);
});

test("a header in a match is aimed and timed with the keyboard, and counts", async ({ page }) => {
  await open(page, atMoment("ST", "head-back"));
  const before = await goals(page);
  await page.getByRole("button", { name: /Head it at goal.*you play it in 3D/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("application", { name: "The header" }).focus();
  const aim = dialog.getByRole("status", { name: "Aim" });
  await expect(aim).toHaveText("Mid-height, left");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowDown");
  await expect(aim).toHaveText("Low, left corner");
  await page.keyboard.press("Space");
  await expect(dialog.getByRole("button", { name: "Jump", exact: true })).toBeVisible();
  await page.keyboard.press("Space");
  const told = dialog.getByRole("status").filter({ hasNotText: "corner" });
  await expect(told).not.toBeEmpty({ timeout: 90_000 });
  expect((await goals(page)).cursor).toBeGreaterThan(before.cursor);
  await dialog.getByRole("button", { name: "Play on" }).click({ timeout: 90_000 });
  await expect(page.getByText(/Header · (Well timed|Badly timed|Missed)/)).toBeVisible();
});

for (const { path, stage, missed, tally } of [
  { path: "/header", stage: "The header", missed: "It goes over you", tally: "0 scored from 1" },
  { path: "/finish", stage: "The finish", missed: "It runs past you", tally: "0 scored from 1" },
  {
    path: "/stop",
    stage: /The striker|The block/,
    missed: /He turns past you|He gets his shot away/,
    tally: "0 stopped from 1",
  },
  {
    path: "/lay-off",
    stage: "The lay-off",
    missed: "You miss it",
    tally: "0 scored from 1",
  },
  { path: "/corner", stage: "The corner", missed: "Headed away", tally: "0 came off from 1" },
  {
    path: "/aerial",
    stage: "The high ball",
    missed: /He gets there first|You miss it/,
    tally: "0 won from 1",
  },
]) {
  test(`${path} can be practised, and has no accessibility, console or CSP problems`, async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    await page.goto(path);
    const scene = page.getByRole("application", { name: stage });
    const missing = page.getByText("needs 3D graphics");
    await expect(scene.or(missing)).toBeVisible();
    test.skip(await missing.isVisible(), "No WebGL in this browser");
    await page.getByRole("button", { name: "Start" }).click();
    await expect(page.getByText(missed)).toBeVisible({ timeout: 90_000 });
    await page.getByRole("button", { name: "Again" }).click({ timeout: 90_000 });
    await expect(page.getByText(tally)).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
    expect(problems).toEqual([]);
  });
}

for (const { position, id, choice, stage, verb, told } of [
  {
    position: "CM",
    id: "burst",
    choice: /Run beyond the strikers/,
    stage: "The finish",
    verb: "Hit it",
    told: /First time · (Well timed|Badly timed|Missed)/,
  },
  {
    position: "CB",
    id: "mark",
    choice: /Stick tight to your man/,
    stage: "The high ball",
    verb: "Jump",
    told: /In the air · /,
  },
  {
    position: "CB",
    id: "throw-yourself",
    choice: /Throw yourself in front of it/,
    stage: "The block",
    verb: "Throw yourself",
    told: /Defending · /,
  },
  {
    position: "ST",
    id: "back-across",
    choice: /Head it back across goal/,
    stage: "The lay-off",
    verb: "Head it to him",
    told: /For a team-mate · /,
  },
  {
    position: "CB",
    id: "in-front",
    choice: /Step in front before it gets there/,
    stage: "The striker",
    verb: "Step in front",
    told: /Defending · /,
  },
  {
    position: "GK",
    id: "punch",
    choice: /Punch it clear/,
    stage: "The high ball",
    verb: "Punch it",
    told: /In the air · /,
  },
] as const) {
  test(`a ${position} plays "${id}" in a match with one key, and it counts`, async ({ page }) => {
    await open(page, atMoment(position, id));
    const before = await goals(page);
    await page.getByRole("button", { name: choice }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("application", { name: stage }).focus();
    await page.keyboard.press("Space");
    await expect(dialog.getByRole("button", { name: verb, exact: true })).toBeVisible();
    await page.keyboard.press("Space");
    await dialog.getByRole("button", { name: "Play on" }).click({ timeout: 90_000 });
    expect((await goals(page)).cursor).toBeGreaterThan(before.cursor);
    await expect(page.getByText(told)).toBeVisible();
  });
}

test("an attack in a match is one choice made on the run, and counts", async ({ page }) => {
  await open(page, atMoment("CM", "through"));
  const before = await goals(page);
  // Without 3D the three choices are there to roll for.
  const in3d = page.getByRole("checkbox", { name: "Play key moments in 3D" });
  await in3d.uncheck();
  await expect(page.getByRole("button", { name: /Play the ball in behind/ })).toBeVisible();
  await in3d.check();
  await expect(page.getByRole("button", { name: /Play the ball in behind/ })).toBeHidden();
  await page.getByRole("button", { name: /Play it.*you play it in 3D/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Start" }).click();
  await expect(dialog.getByRole("application", { name: "The attack" })).toBeFocused();
  await dialog.getByRole("button", { name: /^Pass/ }).click();
  const told = dialog.getByRole("status").filter({ hasNotText: "Shot:" });
  // It may be cut out: that depends on where everybody is.
  await expect(told).toHaveText(/Good pass|Goal! You set it up|The keeper saves it|Cut out/, {
    timeout: 90_000,
  });
  expect((await goals(page)).cursor).toBeGreaterThan(before.cursor);
  await dialog.getByRole("button", { name: "Play on" }).click({ timeout: 90_000 });
  await expect(
    page.getByText(/^ ?\(?(Pass completed|You set up a goal|Chance made|Pass cut out)\)?$/),
  ).toBeVisible();
});

test("a corner in a match is taken with one key, and it counts", async ({ page }) => {
  await open(page, atMoment("CM", "whip-it"));
  const before = await goals(page);
  await page.getByRole("button", { name: /Play it/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("application", { name: "The corner" }).focus();
  await page.keyboard.press("Space");
  await expect(dialog.getByRole("button", { name: /Near post/ })).toBeVisible();
  await page.keyboard.press("2");
  await dialog.getByRole("button", { name: "Play on" }).click({ timeout: 90_000 });
  expect((await goals(page)).cursor).toBeGreaterThan(before.cursor);
  await expect(page.getByText(/Corner · Balanced · /)).toBeVisible();
});

test("attacks can be practised by keyboard and touch, without accessibility, console or CSP problems", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  // Practice draws a new play each time. This one has a shot and a pass in it.
  let seed = 1;
  while (!Object.values(practicePlay(createRng(seed)).acts).some(({ kind }) => kind === "shoot")) {
    seed += 1;
  }
  await page.addInitScript((drawn) => {
    crypto.getRandomValues = <T>(list: T) => {
      if (list instanceof Uint32Array) list[0] = drawn;
      return list;
    };
  }, seed);
  await page.goto("/attack");
  const stage = page.getByRole("application", { name: "The attack" });
  const missing = page.getByText("needs 3D graphics");
  await expect(stage.or(missing)).toBeVisible();
  test.skip(await missing.isVisible(), "No WebGL in this browser");
  await stage.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByText("Shot: mid-height, left corner")).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: /Pass/ }).first()).toBeVisible();
  // Only the main button of a mouse plays.
  await page.getByRole("button", { name: /^Pass/ }).click({ button: "right" });
  await expect(page.getByRole("button", { name: /^Pass/ })).toHaveAttribute(
    "aria-disabled",
    "false",
  );
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
  // Nothing was chosen, so the defender gets there.
  await expect(page.getByText("Tackled")).toBeVisible({ timeout: 90_000 });
  await page.getByRole("button", { name: "Again" }).click({ timeout: 90_000 });
  await page.getByRole("button", { name: "Start" }).click();
  await page.keyboard.press("2");
  await expect(page.getByText(/came off from 2/)).toBeVisible({ timeout: 90_000 });
  expect(problems).toEqual([]);
});

/** A cup tie that is level after extra time, up to the player's own kick. */
function atShootOut(): Save {
  for (let seed = 1; seed < 40; seed++) {
    const save = newGame(choices("ST"), startClub, seed);
    const season = seasonFor(save, 40);
    const tie = season.fixtures.find(
      ({ decider, home, away }) => decider === "single" && [home, away].includes(save.clubId),
    );
    if (!tie) continue;
    save.week = tie.week;
    save.takers.penalties = "first";
    prepareMatch(save, tie, season, { involvement: "started", enterMinute: 0 });
    Object.assign(save.match!, { exitMinute: null, timeline: [], base: { home: 1, away: 1 } });
    kickOff(save);
    const { match } = save;
    const inExtraTime = !match!.shootOut && matchView(save)?.moment;
    if (inExtraTime) playMoment(save, inExtraTime.moment.options[0].id);
    // Some of them are over before the player's turn comes.
    if (match!.extra && match!.shootOut && matchView(save)?.moment) return save;
  }
  throw new Error("No shoot-out gets to the player");
}

test("a shoot-out is taken with one key, and the card counts the kicks", async ({ page }) => {
  await open(page, atShootOut());
  const marks = page.getByRole("img", { name: /penalties scored/ });
  // They only show at the end of extra time.
  await expect(marks).toHaveCount(2, { timeout: 60_000 });
  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(axe.violations).toEqual([]);
  const kicks = () =>
    page.evaluate((key) => {
      const { match } = JSON.parse(window.localStorage.getItem(key)!);
      return match.shootOut.kicks.length as number;
    }, KEY);
  const before = await kicks();
  await page.getByRole("button", { name: /Play it/ }).click();
  const pitch = page.getByRole("application");
  await expect(pitch).toBeVisible();
  await pitch.focus();
  await page.keyboard.press("Space");
  await expect.poll(kicks, { timeout: 30_000 }).toBeGreaterThan(before);
});
