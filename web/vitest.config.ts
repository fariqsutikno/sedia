import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts", "test/**/*.test.ts"],
    // Tes basis data berbagi satu server dengan e2e dan dev; di bawah beban 5 detik bawaan kadang tidak cukup.
    testTimeout: 20_000,
    globalSetup: ["./test/setup-db.ts"],
  },
});
