import { afterEach, describe, expect, it, vi } from "vitest";
import viteConfig from "../vite.config";

function collectPluginNames(plugins: unknown): string[] {
  if (Array.isArray(plugins)) {
    return plugins.flatMap(collectPluginNames);
  }
  if (
    plugins &&
    typeof plugins === "object" &&
    "name" in plugins &&
    typeof plugins.name === "string"
  ) {
    return [plugins.name];
  }
  return [];
}

describe("vite.config", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("registers the @tailwindcss/vite plugin", () => {
    const config = viteConfig({ command: "serve", mode: "development" });
    const pluginNames = collectPluginNames(config.plugins);
    expect(
      pluginNames.some((name) => name.startsWith("@tailwindcss/vite:")),
    ).toBe(true);
  });

  it("proxies /api to 127.0.0.1:3001 by default", () => {
    vi.stubEnv("PORT", "");
    const config = viteConfig({ command: "serve", mode: "development" });
    expect(config.server?.proxy?.["/api"]).toEqual({
      target: "http://127.0.0.1:3001",
    });
  });

  it("uses PORT from env for the /api proxy target", () => {
    vi.stubEnv("PORT", " 4321 ");
    const config = viteConfig({ command: "serve", mode: "development" });
    expect(config.server?.proxy?.["/api"]).toEqual({
      target: "http://127.0.0.1:4321",
    });
  });

  it("gives vite preview the same /api proxy as the dev server", () => {
    vi.stubEnv("PORT", " 4321 ");
    const config = viteConfig({ command: "serve", mode: "production" });
    expect(config.preview?.proxy?.["/api"]).toEqual({
      target: "http://127.0.0.1:4321",
    });
    expect(config.preview?.proxy).toEqual(config.server?.proxy);
  });

  it("serves vite preview on the dev port, so localStorage carries over", () => {
    const config = viteConfig({ command: "serve", mode: "production" });
    expect(config.preview).toMatchObject({ port: 5173, strictPort: true });
    expect(config.server?.port ?? 5173).toBe(config.preview?.port);
  });
});
