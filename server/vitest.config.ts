import { defineConfig } from "vitest/config";

export default defineConfig({
  // A loaded machine (parallel agents, CI) can stall a test past 5 s.
  test: { testTimeout: 15_000 },
});
