import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    globals: false,
    // Some tests play dozens of whole seasons to check balance and variety, and the machines
    // that check each push are about half as fast as a laptop.
    testTimeout: 120_000,
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.mjs"],
    coverage: {
      provider: "v8",
      // Business logic is measured here; screens are covered by the browser tests in e2e/.
      include: ["src/game/**/*.ts", "src/lib/**/*.ts", "src/proxy.ts"],
      exclude: ["src/**/*.test.{ts,tsx}"],
      reporter: ["text", "lcov"],
      // Starting floor. Raise it as the project grows (default target: 80% on business logic).
      thresholds: { lines: 80, functions: 80, branches: 70, statements: 80 },
    },
  },
});
