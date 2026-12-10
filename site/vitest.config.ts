import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/unit/**/*.test.ts", "test/dom/**/*.test.ts", "test/worker/**/*.test.ts"],
    environment: "node",
  },
});
