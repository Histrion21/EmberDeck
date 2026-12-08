// Showcase capture (screenshots and clips for README/docs). Started by scripts/showcase/Update-Showcase.ps1, which
// runs a real EmberDeck host with an empty --data-dir and a DevTools port. Not part of the normal test runs.
import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./showcase",
  testMatch: "*.showcase.ts",
  workers: 1,
  fullyParallel: false,
  timeout: 15 * 60_000,
  retries: 0,
  // A missing element fails fast instead of recording until the test times out.
  use: { actionTimeout: 20_000 },
  expect: { timeout: 20_000 },
  reporter: [["list"]],
  outputDir: "../../artifacts/showcase/test-results",
});
