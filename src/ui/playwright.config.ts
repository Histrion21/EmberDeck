import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  fullyParallel: false,
  timeout: 120_000,
  retries: 0,
  reporter: [
    ["list"],
    ["json", { outputFile: "../../artifacts/ui-test-results.json" }],
  ],
  outputDir: "../../artifacts/test-results",
});
