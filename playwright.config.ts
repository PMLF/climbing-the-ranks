import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3000);
const channel = process.env.PW_CHANNEL || undefined;
// A Chromium that is already on the machine, for places where Playwright can't download one.
const executablePath = process.env.PW_EXECUTABLE || undefined;
const chromium = { channel, launchOptions: { executablePath } };

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
    // Screens show everything at once for tests; the staged reveal has its own test.
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [
    // Set PW_CHANNEL=chrome to use an installed Chrome instead of downloading Chromium.
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"], ...chromium } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"], ...chromium } },
    // Firefox and WebKit (the Safari engine) run too, unless PW_CHROMIUM_ONLY=1
    // (for machines where only Chromium can be installed).
    ...(process.env.PW_CHROMIUM_ONLY
      ? []
      : [
          { name: "desktop-firefox", use: { ...devices["Desktop Firefox"] } },
          { name: "desktop-webkit", use: { ...devices["Desktop Safari"] } },
          { name: "mobile-webkit", use: { ...devices["iPhone 15"] } },
        ]),
  ],
  // Tests run against the production build (run `npm run build` first, or use `npm run test:e2e`).
  webServer: {
    command: `npm run start -- --port ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
