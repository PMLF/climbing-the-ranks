import AxeBuilder from "@axe-core/playwright";
import { stat } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { seasonOver } from "../src/game/ranking.fixture";
import { pushFeed } from "../src/game/feed";
import { ensurePeer, meetPeer, PEER_KEY } from "../src/game/peer";
import type { Save } from "../src/game/state";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function open(page: Page, save: Save, path: string) {
  await page.addInitScript((value) => {
    if (!window.localStorage.getItem("climbing-the-ranks:save")) {
      window.localStorage.setItem("climbing-the-ranks:save", value);
    }
  }, JSON.stringify(save));
  await page.goto(path);
}

async function accessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(results.violations).toEqual([]);
}

/** What is shared is kept on the page, instead of opening what the device has for it. */
async function withSharing(page: Page) {
  await page.addInitScript(() => {
    const shared: string[] = [];
    Object.assign(window, { shared });
    Object.assign(navigator, {
      canShare: () => true,
      share: async ({ files, url }: ShareData) =>
        void shared.push(url ?? `${files![0]!.name} ${files![0]!.type} ${files![0]!.size}`),
    });
  });
}
const shared = (page: Page) =>
  page.evaluate(() => (window as unknown as { shared: string[] }).shared);

test("the season becomes a picture to save", async ({ page }) => {
  await page.addInitScript(() => Object.assign(navigator, { canShare: undefined }));
  await open(page, seasonOver(), "/season");
  await page.getByRole("button", { name: "Share the season" }).click();
  const popup = page.getByRole("dialog", { name: "Share the season" });
  await expect(popup.getByRole("img", { name: /goals, \d+ honours/ })).toBeVisible();
  await expect(popup.getByRole("button", { name: "Share", exact: true })).toHaveCount(0);
  await accessible(page);

  const saving = page.waitForEvent("download");
  await popup.getByRole("button", { name: "Save image" }).click();
  const picture = await saving;
  expect(picture.suggestedFilename()).toBe("climbing-the-ranks-season.png");
  expect((await stat(await picture.path())).size).toBeGreaterThan(30_000);
  await popup.getByRole("button", { name: "Close" }).click();
  await expect(popup).toBeHidden();
});

test("a phone shares a match, a new shirt and a rivalry", async ({ page }) => {
  await withSharing(page);
  const save = seasonOver();
  ensurePeer(save);
  save.people[PEER_KEY] = meetPeer(save);
  const [to, from] = [save.clubId, "torrense-sc"];
  pushFeed(save, {
    type: "match",
    report: {
      competition: "Portuguese Cup",
      round: "Final",
      home: "One",
      away: "Two",
      homeId: to,
      awayId: from,
      score: "3–2",
      involvement: "started",
      minutes: 90,
      rating: 9.4,
      goals: 3,
      assists: 0,
      events: [],
    },
  });
  pushFeed(save, { type: "signing", how: "signs", from, to, shirt: 9 });
  await open(page, save, "/play");

  const share = async (name: string, says: RegExp, file: string) => {
    await page.getByRole("button", { name }).click();
    const popup = page.getByRole("dialog", { name });
    await expect(popup.getByRole("img", { name: says })).toBeVisible();
    await popup.getByRole("button", { name: "Share", exact: true }).click();
    await expect.poll(async () => (await shared(page)).at(-1)).toContain(`${file} image/png`);
    await popup.getByRole("button", { name: "Close" }).click();
    await expect(popup).toBeHidden();
  };
  await share("Share One 3–2 Two", /^Hat-trick in the final/, "climbing-the-ranks-match.png");
  await share("Share the move", /^Official: .+ number 9/, "climbing-the-ranks-move.png");
  await accessible(page);
  await page.getByRole("button", { name: "People" }).first().click();
  await share("Share you and your rival", /Overall \d+ and \d+/, "climbing-the-ranks-rival.png");
});

test("a career that is over becomes a picture", async ({ page }) => {
  await withSharing(page);
  await open(page, { ...seasonOver(), phase: "retired" }, "/season");
  await page.getByRole("button", { name: "Share your career" }).click();
  const popup = page.getByRole("dialog", { name: "Share your career" });
  await expect(popup.getByRole("img", { name: /^The career of/ })).toBeVisible();
  await accessible(page);
  await popup.getByRole("button", { name: "Share", exact: true }).click();
  await expect.poll(() => shared(page)).toHaveLength(1);
});

test("a friend is sent the same start and what there is to beat", async ({ page }) => {
  await withSharing(page);
  const over = seasonOver();
  await open(page, over, "/season");
  await page.getByRole("button", { name: "Challenge a friend" }).click();
  await expect.poll(async () => (await shared(page)).length).toBe(1);
  const link = new URL((await shared(page))[0]!);

  await page.goto(`/new${link.hash}`);
  const challenge = page.getByRole("region", { name: "A friend challenges you" });
  await expect(challenge).toContainText(`${over.trophies.length} honours`);
  await expect(page.getByLabel("Position")).toHaveCount(0);
  await expect(page.getByText("Where do you want to start?")).toHaveCount(0);
  await accessible(page);
  await page.getByLabel("First name").fill("Rui");
  await page.getByLabel("Last name").fill("Teste");
  await page
    .getByRole("radio", { name: /^Number/ })
    .first()
    .check();
  await page.getByRole("button", { name: "Start my career" }).click();
  await expect(page).toHaveURL(/\/play$/);
  const kept = await page.evaluate(
    () => JSON.parse(window.localStorage.getItem("climbing-the-ranks:save")!) as Save,
  );
  expect(kept).toMatchObject({ seed: over.seed, clubId: over.clubs[0]!.clubId });
  expect(kept.challenge?.honours).toBe(over.trophies.length);
});

test("a season says how the challenge is going", async ({ page }) => {
  const challenge = { seasons: 2, honours: 0, goals: 4999, overall: 50 };
  await open(page, { ...seasonOver(), challenge }, "/season");
  const card = page.getByRole("region", { name: "Your friend’s challenge" });
  await expect(card.getByRole("row", { name: /Goals/ })).toContainText("4999");
  await accessible(page);
});
