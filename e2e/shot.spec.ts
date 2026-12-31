import { stat } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { playOut, RESULTS, waits } from "./aiming";

const stage = (page: Page) => page.getByRole("application", { name: "The shot" });
const aim = (page: Page) => page.getByRole("status", { name: "Aim" });
const all = (page: Page) => page.locator("body");
const over = (page: Page) => page.getByRole("button", { name: "Again", exact: true });

// Drawing in software, as test machines do, is slow: a smaller picture is drawn faster, and on a
// bad day a whole play still takes its time.
test.beforeEach(async ({ page, isMobile }) => {
  test.setTimeout(180_000);
  if (!isMobile) await page.setViewportSize({ width: 800, height: 600 });
});

/** Opens the shot, or skips the test where this browser cannot draw in 3D at all. */
async function open(page: Page) {
  await page.goto("/shot");
  const missing = page.getByText("needs 3D graphics");
  await expect(stage(page).or(missing)).toBeVisible();
  test.skip(await missing.isVisible(), "No WebGL in this browser");
}

test.describe("the 3D shot", () => {
  test("can be aimed, taken and watched again with the keyboard alone", async ({ page }) => {
    await open(page);
    await waits(all(page));
    await stage(page).focus();
    for (let i = 0; i < 24; i++) await page.keyboard.press("ArrowRight");
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
    await expect(aim(page)).toHaveText("Low, right corner");

    await page.keyboard.press("Space");
    await playOut(page, all(page), over(page));
    await expect(page.getByRole("status")).toHaveText(RESULTS);
    const result = await page.getByRole("status").innerText();
    await expect(page.getByText(/^[01] scored from 1$/)).toBeVisible();

    await page.getByRole("button", { name: "Watch again" }).click({ timeout: 90_000 });
    await expect(page.getByRole("status")).toHaveText(result);
    await expect(page.getByText(/^[01] scored from 1$/)).toBeVisible();

    await over(page).click();
    await expect(stage(page)).toBeFocused();
    await expect(page.getByRole("status")).toHaveText("");
  });

  test("can be kept as a video", async ({ page }) => {
    await open(page);
    await waits(all(page));
    await stage(page).focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Space");
    await playOut(page, all(page), over(page));
    const save = page.getByRole("button", { name: "Save the video" });
    const able = await page.evaluate(() => typeof MediaRecorder !== "undefined");
    test.skip(!able, "This browser cannot make videos");

    const saving = page.waitForEvent("download", { timeout: 90_000 });
    await save.click();
    await expect(page.getByRole("button", { name: "Saving the video" })).toBeVisible();
    const video = await saving;
    expect(video.suggestedFilename()).toMatch(/^climbing-the-ranks(-[a-z]+)+\.(mp4|webm)$/);
    expect((await stat(await video.path())).size).toBeGreaterThan(20_000);
    await expect(save).toBeEnabled();
    await expect(page.getByText(/^[01] scored from 1$/)).toBeVisible();
  });

  test("is played by pulling back from the ball and letting go", async ({ page }) => {
    await open(page);
    await waits(all(page));
    const box = (await stage(page).boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height * 0.6];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + box.width * 0.3, y + box.height * 0.25, { steps: 5 });
    await expect(aim(page)).toHaveText("High, left corner");
    await expect(page.getByText("Risky")).toBeVisible();
    // Back to where it began: letting go there plays nothing.
    await page.mouse.move(x + 2, y + 2, { steps: 3 });
    await expect(aim(page)).toHaveCount(0);
    await page.mouse.up();
    await waits(all(page));

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - box.width * 0.2, y + box.height * 0.1, { steps: 5 });
    await page.mouse.up();
    await playOut(page, all(page), over(page));
    await expect(page.getByRole("status")).toHaveText(RESULTS);
  });

  test("can be aimed with a tap, and played with a button", async ({ page }) => {
    await open(page);
    await waits(all(page));
    const box = (await stage(page).boundingBox())!;
    // Straight down the middle of the picture is the middle of the goal.
    let aimed = false;
    for (let down = 0.3; down < 0.6 && !aimed; down += 0.03) {
      await page.mouse.click(box.x + box.width / 2, box.y + box.height * down);
      aimed = await page.getByText("Low, centre", { exact: true }).isVisible();
    }
    expect(aimed).toBe(true);
    await expect(page.getByText("Safe")).toBeVisible();
    await page.getByRole("button", { name: "Play it" }).click();
    await playOut(page, all(page), over(page));
    await expect(page.getByRole("status")).toHaveText(RESULTS);
  });

  test("has no accessibility, console or CSP problems", async ({ page }) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    page.on("pageerror", (error) => problems.push(error.message));
    await open(page);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
    expect(problems).toEqual([]);
  });

  test("can be a free kick over a wall", async ({ page }) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(message.text());
    });
    await page.goto("/free-kick");
    const missing = page.getByText("needs 3D graphics");
    await expect(stage(page).or(missing)).toBeVisible();
    test.skip(await missing.isVisible(), "No WebGL in this browser");
    await waits(all(page));
    // Somewhere low on one side the wall is in the way, and that is what it says.
    const box = (await stage(page).boundingBox())!;
    const wall = page.getByText("Into the wall", { exact: true });
    let blocked = false;
    for (let down = 0.36; down < 0.6 && !blocked; down += 0.04) {
      for (let across = 0.2; across < 0.85 && !blocked; across += 0.08) {
        await page.mouse.click(box.x + box.width * across, box.y + box.height * down);
        blocked = await wall.isVisible();
      }
    }
    expect(blocked).toBe(true);
    await stage(page).focus();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Space");
    await playOut(page, all(page), over(page));
    await expect(page.getByRole("status")).toHaveText(RESULTS);
    await expect(page.getByText(/^[01] scored from 1$/)).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
    expect(problems).toEqual([]);
  });

  test("fits a small phone without sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide).toBeLessThanOrEqual(320);
    await waits(all(page));
    await expect(page.getByRole("application")).toBeInViewport({ ratio: 1 });
  });
});

test("the shot explains itself when the browser has no 3D graphics", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/shot");
  await expect(page.getByText("needs 3D graphics")).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to the game" })).toHaveAttribute("href", "/");
});
