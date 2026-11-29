import { afterEach, describe, expect, it, vi } from "vitest";
import viteConfig from "../vite.config";

describe("vite.config", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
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
});
