import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { newGame } from "../src/game/game";
import { isFullTime } from "../src/game/matchplay";
import { ATTRIBUTES } from "../src/game/player";
import { ensurePeer, meetPeer, PEER_KEY } from "../src/game/peer";
import { choices, startClub, step } from "../src/game/playthrough";
import type { Save } from "../src/game/state";
import { startScene } from "../src/game/feed";
import { getEvent } from "../src/game/events";

const KEY = "climbing-the-ranks:save";

async function open(page: Page, save: Save | string, path: string) {
  await page.addInitScript(
    ([key, text]) => {
      if (!sessionStorage.getItem("seeded")) localStorage.setItem(key!, text!);
      sessionStorage.setItem("seeded", "yes");
    },
    [KEY, typeof save === "string" ? save : JSON.stringify(save)],
  );
  await page.goto(path);
}

function midSeason(): Save {
  const save = newGame(choices("CM"), startClub, 3);
  return {
    ...save,
    preseason: null,
    scene: null,
    phase: "training",
    week: 12,
    feed: [],
    feedTotal: 0,
  };
}

test("a scene says which choice it comes from", async ({ page }) => {
  const save = midSeason();
  startScene(
    save,
    getEvent("paper-faces")!,
    {},
    {
      title: "A microphone",
      choice: "Say you will be the best in the world",
      season: 0,
      week: 7,
    },
  );
  await open(page, save, "/play");
  await expect(
    page.getByText("Because you chose “Say you will be the best in the world”, 5 weeks ago"),
  ).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
});

test("an injured player is not asked to plan training", async ({ page }) => {
  await open(page, { ...midSeason(), injuredUntil: 14 }, "/play");
  await expect(page.getByText("You are injured")).toBeVisible();
  await expect(page.getByText("3 weeks to go")).toBeVisible();
  await expect(page.getByRole("radio", { name: /passing/i })).toHaveCount(0);
  await page.getByRole("button", { name: /^(Start the week|Skip the drill)$/ }).click();
  await expect(page.getByText("You are injured")).toHaveCount(0);
});

test("the end of a career looks back on what happened", async ({ page }) => {
  const save: Save = {
    ...midSeason(),
    phase: "retired",
    turningPoints: [
      {
        season: "2031/32",
        title: "Straight goalposts",
        text: "It ends eleven all, like it always did.",
      },
    ],
  };
  await open(page, save, "/season");
  await expect(page.getByRole("heading", { name: "What you will remember" })).toBeVisible();
  await expect(page.getByText("It ends eleven all, like it always did.")).toBeVisible();
});

test("a damaged career is not thrown away without a word", async ({ page }) => {
  await open(page, JSON.stringify({ ...midSeason(), week: 99 }), "/");
  await expect(page.getByText(/is damaged and cannot be opened/)).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export save" }).click();
  expect((await download).suggestedFilename()).toBe("climbing-the-ranks-save.json");
});

test("a week that ends with something open is answered in the next one", async ({ page }) => {
  const save = midSeason();
  save.phase = "result";
  save.scheduled = [{ eventId: "open-ticket", week: 13, cast: {} }];
  save.feed = [
    { type: "open", kind: "note", text: "Somebody has bought one ticket in your name." },
  ];
  save.feedTotal = 1;
  await open(page, save, "/play");
  await expect(page.getByText("Somebody has bought one ticket in your name.")).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
  await page.getByRole("button", { name: "Next week" }).click();
  await page.getByRole("button", { name: "Skip the drill" }).click();
  await expect(
    page.getByRole("heading", { name: "Somebody has collected your ticket" }),
  ).toBeVisible();
});

test("the career rival is next to the player, during a career and after it", async ({ page }) => {
  const save = midSeason();
  ensurePeer(save);
  const { name } = (save.people[PEER_KEY] = meetPeer(save));
  save.peer!.duels = { won: 2, drawn: 0, lost: 1 };
  await open(page, save, "/play");
  await page.getByRole("button", { name: "People" }).first().click();
  const both = page.getByRole("region", { name: "You and your career rival" });
  await expect(both.getByRole("rowheader", { name: "Overall" })).toBeVisible();
  await expect(both.getByText("2 won")).toBeVisible();
  const during = await new AxeBuilder({ page }).analyze();
  expect(during.violations).toEqual([]);
  await both.getByRole("button", { name, exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("your career rival, at");

  await page.evaluate(
    ([key, text]) => localStorage.setItem(key!, text!),
    [KEY, JSON.stringify({ ...save, phase: "retired" })],
  );
  await page.goto("/season");
  await expect(both.getByRole("rowheader", { name: "Games" })).toBeVisible();
  const after = await new AxeBuilder({ page }).analyze();
  expect(after.violations).toEqual([]);
});

/** A match that is over, in which the player did all there is to do. */
function wellPlayed(): Save {
  let save = newGame(choices("ST"), startClub, 1);
  for (let guard = 0; guard < 300; guard++) {
    const item = save.feed.findLast(({ type }) => type === "match");
    if (item?.type === "match" && item.report.rating !== null) {
      Object.assign(item.report, { goals: 2, assists: 1, rating: 9 });
      return save;
    }
    save = step(save);
  }
  throw new Error("Never played");
}

test("the goals of a match stand next to the ball, on one line", async ({ page }) => {
  await open(page, wellPlayed(), "/play");
  const goals = page.locator("strong", { hasText: "2 goals" }).last();
  await expect(goals).toBeVisible();
  const [text, icon] = await goals.evaluate((element) => {
    const range = document.createRange();
    range.selectNode(
      [...element.childNodes].find((node) => node.nodeType === 3 && node.textContent!.trim())!,
    );
    const middle = ({ top, bottom }: DOMRect) => (top + bottom) / 2;
    return [
      middle(range.getBoundingClientRect()),
      middle(element.querySelector("svg")!.getBoundingClientRect()),
    ];
  });
  expect(Math.abs(text! - icon!)).toBeLessThan(5);
});

/** The final whistle of a final that has been won, still to be blown. */
function aboutToLift(): Save {
  for (let seed = 1; seed < 30; seed++) {
    let save = newGame(choices("ST"), startClub, seed);
    // They begin with the super cup.
    save.clubId = "fc-portuense";
    for (const attribute of ATTRIBUTES) save.player.attributes[attribute] = 16;
    for (let guard = 0; save.phase !== "done" && guard < 900; guard++) {
      const before = save;
      save = step(save);
      if (before.phase !== "match" || !before.match || !isFullTime(before.match)) continue;
      const fresh = save.feed.slice(-(save.feedTotal - before.feedTotal));
      if (fresh.some((item) => item.type === "honour" && item.prize === "trophy")) return before;
    }
  }
  throw new Error("Never won anything");
}

test("a cup is lifted after the final, and can be watched again", async ({ page }) => {
  await open(page, aboutToLift(), "/play");
  await page.getByRole("button", { name: "Leave the pitch" }).click();
  const lifting = page.getByRole("dialog", { name: /winners$/ });
  await expect(lifting).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
  await lifting.getByRole("button", { name: "Continue" }).click();
  await expect(lifting).toBeHidden();

  const card = page.getByRole("region", { name: /winners$/ });
  await card.getByRole("button", { name: /^Watch it again/ }).click();
  await expect(lifting).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(lifting).toBeHidden();

  // It is not celebrated again whenever the game is opened.
  await page.reload();
  await expect(card).toBeVisible();
  await expect(lifting).toBeHidden();
});
