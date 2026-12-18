import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { loadEnv, type Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { THEME_TOGGLE_ENABLED, themeBootScript } from "./src/utils/theme";

/** Sets `data-theme` before paint, following the same flag as the App. */
const themeBoot: Plugin = {
  name: "theme-boot",
  transformIndexHtml: () => [
    {
      tag: "script",
      children: themeBootScript(THEME_TOGGLE_ENABLED),
      injectTo: "head-prepend",
    },
  ],
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, "..", "");
  const apiPort = env.PORT?.trim() || "3001";
  const proxy = { "/api": { target: `http://127.0.0.1:${apiPort}` } };
  return {
    plugins: [themeBoot, react(), tailwindcss()],
    server: { proxy },
    // Explicit so `pnpm start` (vite preview) keeps the same /api proxy.
    preview: { proxy },
    test: {
      environment: "jsdom",
      setupFiles: "./src/test/setup.ts",
      // A loaded machine (parallel agents, CI) can stall a test past 5 s.
      testTimeout: 15_000,
    },
  };
});
