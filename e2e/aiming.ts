import { expect, type Locator, type Page } from "@playwright/test";

/** What a shot can come to, once a ball that came back has been dealt with. */
export const RESULTS =
  /^(Goal!|Saved|Into the wall|Off the post|Off the bar|Wide|Over the bar|Cleared|Rebound missed|Goal, second time!|He puts it in!) (Early|Late|Spot on)$/;

const waiting = (on: Locator) => on.getByText("Pull the ball back, aim, and let go.");

/** It has stopped, and stays so until the player lets go. */
export const waits = (on: Locator) => expect(waiting(on)).toBeVisible({ timeout: 90_000 });

/** Pulls back from the ball and lets go: down to play it forward, left to aim right. */
export async function pull(page: Page, on: Locator, right: number, down: number) {
  const box = (await on.getByRole("application").boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height * 0.5];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + box.width * right, y + box.height * down, { steps: 5 });
  await page.mouse.up();
}

/**
 * Plays on until `over` is there. It can stop again on the way: past a defender, and when the ball
 * comes back to the player.
 */
export async function playOut(page: Page, on: Locator, over: Locator) {
  for (let stops = 0; stops < 3; stops++) {
    await expect(over.or(waiting(on))).toBeVisible({ timeout: 90_000 });
    if (await over.isVisible()) return;
    await pull(page, on, 0.12, 0.12);
  }
  await expect(over).toBeVisible({ timeout: 90_000 });
}
