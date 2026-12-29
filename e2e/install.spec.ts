import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("a phone with Safari is told how to install, and nobody else is", async ({ page }) => {
  // Only Safari on a phone has this, and it is false until the page is an app.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "standalone", { value: false, configurable: true });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Install" }).click();
  await expect(page.getByRole("dialog", { name: "Install the game" })).toContainText(
    "Add to Home Screen",
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // An app has nothing left to install.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "standalone", { value: true, configurable: true });
  });
  await page.reload();
  await expect(page.getByRole("link", { name: "New career" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Install" })).toHaveCount(0);
});

test("the app is described, with pictures that are there", async ({ page, request }) => {
  await page.goto("/");
  const address = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await (await request.get(address!)).json();
  expect(manifest.display).toBe("standalone");
  for (const { src } of manifest.icons) {
    expect((await request.get(`/${src}`)).headers()["content-type"]).toBe("image/png");
  }
});

test("there is a way back from a new career", async ({ page }) => {
  await page.goto("/new");
  await page.getByRole("link", { name: "Back" }).click();
  await expect(page.getByRole("heading", { name: "Climbing the Ranks" })).toBeVisible();
});
