import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { playOut, pull, pullUntil, RESULTS, waits } from "./aiming";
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
import { coachPlan, DRILL_NAMES } from "../src/game/training";
import { emptyPoints, type Position } from "../src/game/player";
import { choices, startClub } from "../src/game/playthrough";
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
      save = submitTraining(save, { intensity: "balanced" });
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

/** What the career keeps about how a moment was played. It is not shown: it was seen. */
const noted = (page: Page, what: RegExp) =>
  expect
    .poll(() =>
      page.evaluate((key) => {
        const { log } = JSON.parse(window.localStorage.getItem(key)!).match;
        return log.map(({ detail }: { detail?: string }) => detail ?? "").join("\n") as string;
      }, KEY),
    )
    .toMatch(what);

/** Opens the match and waits for the clock to reach the moment. */
async function open(page: Page, save: Save, in3d = true) {
  await page.addInitScript(
    ([key, value]) => {
      if (!window.localStorage.getItem(key!)) window.localStorage.setItem(key!, value!);
    },
    [KEY, JSON.stringify(save)],
  );
  await page.goto("/play");
  await expect(page.getByRole("heading", { name: /′ ·/ })).toBeVisible({ timeout: 90_000 });
  test.skip(in3d && !(await draws(page)), "No WebGL in this browser");
}

const draws = (page: Page) =>
  page.evaluate(() => document.createElement("canvas").getContext("webgl2") !== null);

test.describe("a shot in a match", () => {
  test("is taken in 3D, counts once, and the match goes on", async ({ page }) => {
    await open(page, atMoment("ST", "side-foot"));
    const before = await goals(page);
    const choice = page.getByRole("button", { name: /Play it/ });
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
    await waits(shot);
    await expect(shot.getByRole("button", { name: /Roll/ })).toHaveCount(0);
    await pull(page, shot, -0.2, 0.12);
    // Kept as it is struck, even if the ball is still to come back.
    expect((await goals(page)).cursor).toBeGreaterThan(before.cursor);
    await expect(shot.getByRole("button", { name: "Back" })).toBeHidden();
    const over = shot.getByRole("button", { name: "Play on" });
    await playOut(page, shot, over);
    const kept = await goals(page);
    await expect(shot.getByRole("status")).toHaveText(RESULTS);
    const scored = /^Goal/.test(await shot.getByRole("status").innerText());
    expect(kept.goals - before.goals).toBe(scored ? 1 : 0);
    await over.click();
    await expect(shot).toHaveCount(0);
    await noted(page, /Aimed .* · (Safe|Balanced|Risky)/);
    expect(await goals(page)).toEqual(kept);
  });

  test("is rolled for only where the browser cannot draw", async ({ page }) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await open(page, atMoment("ST", "side-foot"), false);
    await expect(page.getByRole("button", { name: /Play it/ })).toHaveCount(0);
    await page.getByRole("button", { name: /Side-foot it low/ }).click();
    await noted(page, /d20 \d+ .* against \d+/);
  });
});

const SLIDE = /sliding tackle/;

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
  await expect(tackle.getByRole("status")).toHaveText(
    /^(Ball won!|Loose ball|Foul) (Early|Late|Spot on)$/,
    {
      timeout: 90_000,
    },
  );
  await tackle.getByRole("button", { name: "Play on" }).click({ timeout: 90_000 });
  await noted(page, /Sliding tackle · (Ball won|Loose ball|Foul)/);
});

test("a tackle left unmade lets the forward through", async ({ page }) => {
  await open(page, atMoment("CB", "slide"));
  await page.getByRole("button", { name: SLIDE }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await noted(page, /Sliding tackle · You were beaten/);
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
  await page.getByRole("button", { name: "Again", exact: true }).click({ timeout: 90_000 });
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
  await page.getByRole("button", { name: /Come out two steps/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("application", { name: "The save" }).focus();
  await page.keyboard.press("Space");
  // There is nothing to press: only the finger, or the space bar.
  await expect(dialog.getByRole("button", { name: "Start" })).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "Dive", exact: true })).toBeHidden();
  // Kept as a goal from the start, until there is a dive.
  expect((await goals(page)).cursor).toBeGreaterThan(before.cursor);
  await page.keyboard.press("Space");
  await expect(dialog.getByRole("status")).toHaveText(/^(Saved!|Goal) (Early|Late|Spot on)$/, {
    timeout: 90_000,
  });
  const words = await dialog.getByRole("status").textContent();
  await dialog.getByRole("button", { name: "Play on" }).click({ timeout: 90_000 });
  await noted(page, words === "Saved!" ? /Facing a shot · Saved/ : /Facing a shot · They scored/);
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
  // A swipe, from anywhere: as far as it goes is as far as he goes.
  const box = (await stage.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.8);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.7, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByRole("status")).toHaveText(/^(Saved!|Goal) (Early|Late|Spot on)$/, {
    timeout: 90_000,
  });
  await page.getByRole("button", { name: "Again", exact: true }).click({ timeout: 90_000 });
  await expect(page.getByText(/^[01] saved from 1$/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
  expect(problems).toEqual([]);
});

test("a header in a match is aimed with the keyboard, and counts", async ({ page }) => {
  await open(page, atMoment("ST", "head-back"));
  const before = await goals(page);
  await page.getByRole("button", { name: /Head it at goal/ }).click();
  const dialog = page.getByRole("dialog");
  await waits(dialog);
  await dialog.getByRole("application", { name: "The header" }).focus();
  const aim = dialog.getByRole("status", { name: "Aim" });
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
  for (let i = 0; i < 24 && !(await aim.innerText()).endsWith("left corner"); i++) {
    await page.keyboard.press("ArrowLeft");
  }
  await expect(aim).toHaveText("Low, left corner");
  await page.keyboard.press("Space");
  // How it goes depends on the moment it was played, so it may come back.
  const over = dialog.getByRole("button", { name: "Play on" });
  await playOut(page, dialog, over);
  await over.click();
  expect((await goals(page)).cursor).toBeGreaterThan(before.cursor);
  await noted(page, /Header · Aimed low, left corner/);
});

for (const { path, stage, tally } of [
  { path: "/header", stage: "The header", tally: /^[01] scored from 1$/ },
  { path: "/finish", stage: "The finish", tally: /^[01] scored from 1$/ },
  { path: "/lay-off", stage: "The lay-off", tally: /^[01] scored from 1$/ },
  { path: "/corner", stage: "The corner", tally: /^[01] came off from 1$/ },
  { path: "/attack", stage: "The attack", tally: /^[01] came off from 1$/ },
]) {
  test(`${path} can be practised by pulling, and has no accessibility, console or CSP problems`, async ({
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
    const all = page.locator("body");
    await waits(all);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
    await pull(page, all, 0.12, 0.12);
    const over = page.getByRole("button", { name: "Again", exact: true });
    await playOut(page, all, over);
    await expect(page.getByText(tally)).toBeVisible();
    await over.click();
    await waits(all);
    expect(problems).toEqual([]);
  });
}

test("a ball that comes back can be put in at the second go", async ({ page }) => {
  // The same luck every time: the keeper saves the first one, and the player gets to it.
  await page.addInitScript((seed) => {
    Object.defineProperty(crypto, "getRandomValues", {
      value: (into: Uint32Array) => into.fill(seed),
    });
  }, 6);
  await page.goto("/header");
  const body = page.locator("body");
  const missing = page.getByText("needs 3D graphics");
  await expect(page.getByRole("application").or(missing)).toBeVisible();
  test.skip(await missing.isVisible(), "No WebGL in this browser");
  await waits(body);
  await pull(page, body, 0.13, 0.05);
  // It stops again, for the rebound.
  await expect(body.getByText("Pull the ball back, aim, and let go.")).toBeHidden();
  await waits(body);
  await expect(body.getByText("0 scored from 0")).toBeVisible();
  await pull(page, body, -0.2, 0.1);
  await expect(body.getByText("Goal, second time!")).toBeVisible({ timeout: 60_000 });
  await expect(body.getByText("1 scored from 1")).toBeVisible();
});

test("a corner can be pulled as far as the far post without leaving the picture", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await page.goto("/corner");
  const scene = page.getByRole("application", { name: "The corner" });
  const missing = page.getByText("needs 3D graphics");
  await expect(scene.or(missing)).toBeVisible();
  test.skip(await missing.isVisible(), "No WebGL in this browser");
  await waits(page.locator("body"));
  const box = (await scene.boundingBox())!;
  const [x, top] = [box.x + box.width / 2, box.y + 30];
  await page.mouse.move(x, top);
  await page.mouse.down();
  await page.mouse.move(x, top + 30);
  // Where the ball is, and so how much room there is for a finger under it.
  const ball = await scene
    .locator("line")
    .evaluate((line) => (line as SVGLineElement).y1.baseVal.value);
  const room = box.height - ball;
  const words = new Set<string>();
  for (let down = 40; down <= room; down += 6) {
    for (const across of [-0.15, 0, 0.15]) {
      await page.mouse.move(x + across * down, top + down);
      words.add(await page.getByRole("status", { name: "Aim" }).innerText());
    }
  }
  expect([...words]).toEqual(expect.arrayContaining(["Near post", "Far post"]));
});

for (const { path, stage, missed, tally } of [
  {
    path: "/stop",
    stage: /The striker|The block/,
    missed: /He turns past you|He gets his shot away/,
    tally: "0 stopped from 1",
  },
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
    await page.getByRole("button", { name: "Again", exact: true }).click({ timeout: 90_000 });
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
    await noted(page, told);
  });
}

for (const { position, id, choice, by, told } of [
  {
    position: "CM",
    id: "burst",
    choice: /Run beyond the strikers/,
    by: [0.1, 0.12],
    told: /First time · Aimed /,
  },
  // The same chance, sent on to the team-mate and headed at goal instead.
  {
    position: "ST",
    id: "back-across",
    choice: /Head it back across goal/,
    by: "Pass",
    told: /For a team-mate · /,
  },
  {
    position: "ST",
    id: "back-across",
    choice: /Head it back across goal/,
    by: [0.1, 0.12],
    told: /Shot · Aimed /,
  },
  { position: "CM", id: "whip-it", choice: /Play it/, by: [0.1, 0.12], told: /Corner · / },
] as const) {
  test(`a ${position} plays "${id}" in a match by pulling (${by}), and it counts`, async ({
    page,
  }) => {
    await open(page, atMoment(position, id));
    const before = await goals(page);
    await page.getByRole("button", { name: choice }).click();
    const dialog = page.getByRole("dialog");
    await waits(dialog);
    expect(await goals(page)).toEqual(before);
    if (typeof by === "string") await pullUntil(page, dialog, by);
    else await pull(page, dialog, by[0], by[1]);
    const over = dialog.getByRole("button", { name: "Play on" });
    await playOut(page, dialog, over);
    await over.click();
    expect((await goals(page)).cursor).toBeGreaterThan(before.cursor);
    await noted(page, told);
  });
}

test("an attack in a match waits for the player to aim, and counts", async ({ page }) => {
  await open(page, atMoment("CM", "through"));
  const before = await goals(page);
  // What is played is not also there to roll for.
  await expect(page.getByRole("button", { name: /Play the ball in behind/ })).toHaveCount(0);
  await page.getByRole("button", { name: /Play it/ }).click();
  const dialog = page.getByRole("dialog");
  await waits(dialog);
  await dialog.getByRole("application", { name: "The attack" }).focus();
  // It waits for as long as it takes, and leaving costs nothing.
  await page.waitForTimeout(2_000);
  await dialog.getByRole("button", { name: "Back" }).click();
  expect(await goals(page)).toEqual(before);

  await page.getByRole("button", { name: /Play it/ }).click();
  await waits(dialog);
  await dialog.getByRole("application", { name: "The attack" }).focus();
  await page.keyboard.press("ArrowUp");
  await expect(dialog.getByRole("status", { name: "Aim" })).not.toBeEmpty();
  await pull(page, dialog, 0.02, 0.3);
  const over = dialog.getByRole("button", { name: "Play on" });
  await playOut(page, dialog, over);
  await over.click();
  expect((await goals(page)).cursor).toBeGreaterThan(before.cursor);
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
  await waits(page.getByRole("dialog"));
  await pitch.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Space");
  await expect.poll(kicks, { timeout: 30_000 }).toBeGreaterThan(before);
});

test("how to play and how hard to work are chosen during the match", async ({ page }) => {
  const save = atMoment("CM", "through");
  await page.addInitScript(
    ([key, value]) => {
      if (!window.localStorage.getItem(key!)) window.localStorage.setItem(key!, value!);
    },
    [KEY, JSON.stringify(submitMoment(save, "through"))],
  );
  await page.goto("/play");
  await page.getByRole("button", { name: "Pause match" }).click();
  await expect(page.getByRole("meter", { name: "Energy" })).toBeVisible();
  const push = page.getByRole("radio", { name: "Push harder" });
  await push.check({ force: true });
  await expect(push).toBeChecked();
  await page.getByRole("radio", { name: "Attacking" }).check({ force: true });
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
  const ways = await page.evaluate(
    (key) => JSON.parse(window.localStorage.getItem(key)!).match.ways,
    KEY,
  );
  expect(ways.at(-1)).toMatchObject({ stance: "attack", effort: "push" });
});

test("an energy drink costs money and fills the energy bar", async ({ page }) => {
  const save = submitMoment(atMoment("CM", "through"), "through");
  save.savings = 100_000;
  save.player.energy = 50;
  save.match!.drinks = [];
  await page.addInitScript(
    ([key, value]) => {
      if (!window.localStorage.getItem(key!)) window.localStorage.setItem(key!, value!);
    },
    [KEY, JSON.stringify(save)],
  );
  await page.goto("/play");
  await page.getByRole("button", { name: "Pause match" }).click();
  const energy = page.getByRole("meter", { name: "Energy" });
  const before = Number(await energy.getAttribute("aria-valuenow"));
  await page.getByRole("button", { name: /^Energy drink/ }).click();
  await expect
    .poll(async () => Number(await energy.getAttribute("aria-valuenow")))
    .toBeGreaterThan(before + 10);
  const left = await page.evaluate(
    (key) => JSON.parse(window.localStorage.getItem(key)!).savings as number,
    KEY,
  );
  expect(left).toBeLessThan(100_000);
});

test("the coach's drill is played in 3D, and then the week goes on", async ({ page }) => {
  let save = atMoment("ST", "side-foot");
  // Back to a Monday with something to do, and the legs to do it.
  save = { ...save, player: { ...save.player, energy: 90 }, injuredUntil: 0 };
  for (let week = 1; week < 40; week++) {
    save = { ...save, week, phase: "training", scene: null, match: null };
    if (coachPlan(save).drill === "shot") break;
  }
  expect(coachPlan(save).drill).toBe("shot");
  await page.addInitScript(
    ([key, value]) => window.localStorage.setItem(key!, value!),
    [KEY, JSON.stringify(save)],
  );
  await page.goto("/play");
  test.skip(!(await draws(page)), "No WebGL in this browser");
  await page.getByRole("button", { name: "Go to training" }).click();
  const drill = page.getByRole("dialog", { name: DRILL_NAMES.shot });
  await waits(drill);
  await pull(page, drill, 0.12, 0.12);
  const onwards = drill.getByRole("button", { name: "Continue" });
  await playOut(page, drill, onwards);
  // Nothing suggests going round again: that is only for trying things out.
  await expect(drill.getByRole("button")).toHaveText([
    "Back",
    "Watch again",
    // Where the browser can make one.
    ...((await page.evaluate(() => typeof MediaRecorder !== "undefined"))
      ? ["Save the video"]
      : []),
    "Continue",
  ]);
  await onwards.click();
  await expect(drill).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Go to training" })).toHaveCount(0);
});
