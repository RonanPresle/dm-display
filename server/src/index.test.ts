import { spawnSync } from "node:child_process";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_PORT, HOST, parsePort, startServer } from "./index.ts";

const servers: Server[] = [];
afterEach(() =>
  Promise.all(
    servers.splice(0).map((s) => new Promise<void>((r) => s.close(() => r()))),
  ),
);

describe("index", () => {
  it("parsePort returns DEFAULT_PORT for empty values and parses 0..65535", () => {
    expect(HOST).toBe("127.0.0.1");
    expect(DEFAULT_PORT).toBe(3001);
    expect(parsePort(undefined)).toBe(3001);
    expect(parsePort("")).toBe(3001);
    expect(parsePort("   ")).toBe(3001);
    expect(parsePort("0")).toBe(0);
    expect(parsePort(" 3001 ")).toBe(3001);
    expect(parsePort("65535")).toBe(65535);
  });

  it("parsePort throws on invalid values", () => {
    for (const bad of ["-1", "65536", "3.14", "abc", "3000a", "1e3"]) {
      expect(() => parsePort(bad)).toThrow(Error);
    }
  });

  it("startServer binds strictly to 127.0.0.1 and rejects on bind error", async () => {
    const s = await startServer({ port: 0 });
    servers.push(s);
    const addr = s.address() as AddressInfo;
    expect(addr.address).toBe("127.0.0.1");
    expect(addr.port).toBeGreaterThan(0);
    await expect(startServer({ port: addr.port })).rejects.toThrow();
  });

  it("auto-starts when executed directly and parses env PORT", () => {
    const entry = fileURLToPath(new URL("./index.ts", import.meta.url));
    const res = spawnSync(process.execPath, [entry], {
      env: { ...process.env, PORT: "bad" },
      encoding: "utf8",
    });
    expect(res.status).not.toBe(0);
    expect(res.stderr).toContain("Invalid PORT");
  });
});
