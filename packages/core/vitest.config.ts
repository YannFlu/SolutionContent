import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Jede Testdatei startet mit frisch migrierter Testdatenbank und Seeds.
    setupFiles: ["./test/reset-database.ts"],
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
});
