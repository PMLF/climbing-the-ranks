import { expect, test } from "@playwright/test";

test("sound can be turned off, and stays off", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Sound on" }).click();
  const off = page.getByRole("button", { name: "Sound off" });
  await expect(off).toBeVisible();
  await page.reload();
  await expect(off).toBeVisible();
});

test("the files of the sounds are served, and may be decoded under the policy", async ({
  page,
}) => {
  await page.goto("/");
  const seconds = await page.evaluate(async () => {
    const context = new AudioContext();
    const names = ["crowd", "goal", "ooh", "kick", "post", "save", "whistle"];
    const read = names.map(async (name) => {
      const data = await (await fetch(`/sounds/${name}.mp3`)).arrayBuffer();
      return (await context.decodeAudioData(data)).duration;
    });
    return Promise.all(read);
  });
  for (const length of seconds) expect(length).toBeGreaterThan(0.05);
});
