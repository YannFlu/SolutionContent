import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${PORT}`, locale: "de-CH", timezoneId: "Europe/Zurich" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Verwendet das Produktions-Build (vorher `pnpm build`).
    command: `pnpm start --port ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      AUTH_DEV_LOGIN: "true",
      SC_ENVIRONMENT: "local",
      AUTH_TRUST_HOST: "true",
      AUTH_URL: `http://localhost:${PORT}`,
      SC_AI_PROVIDER: "mock",
      SC_STORAGE_PATH: "test-results/ablage",
      SC_WORKER_IN_STUDIO: "true",
      SC_WORKER_INTERVAL_MS: "1000",
    },
  },
});
