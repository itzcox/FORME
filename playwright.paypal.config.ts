import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests", testMatch: ["paypal-me.spec.ts","activity.spec.ts"], workers: 1, timeout: 90000,
  use: { baseURL: "http://127.0.0.1:3002", ...devices["Desktop Chrome"], channel: "msedge" },
  webServer: { command: "node node_modules/tsx/dist/cli.mjs scripts/start-paypal-browser-test.mts", url: "http://127.0.0.1:3002", reuseExistingServer: false, timeout: 120000 },
  projects: [{ name: "desktop" }, { name: "tablet", use: { viewport: { width: 768, height: 1024 } } }, { name: "mobile", use: { ...devices["Pixel 7"], channel: "msedge" } }],
});
