import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_PORT,
  HOST,
  loadEnvFileIfExists,
  parsePort,
  startServer,
} from "./index.ts";

describe("index", () => {
  it("parsePort handles default, valid, and invalid values", () => {
    expect([HOST, DEFAULT_PORT]).toEqual(["127.0.0.1", 3001]);
    expect([undefined, "", "   "].map(parsePort)).toEqual([3001, 3001, 3001]);
    expect(["0", " 3001 ", "65535"].map(parsePort)).toEqual([0, 3001, 65535]);
    for (const bad of ["-1", "65536", "3.14", "abc", "3000a", "1e3"]) {
      expect(() => parsePort(bad)).toThrow(Error);
    }
  });

  it("startServer binds strictly to 127.0.0.1 and rejects on bind error", async () => {
    const s = await startServer({ port: 0 });
    try {
      const addr = s.address() as AddressInfo;
      expect(addr.address).toBe("127.0.0.1");
      expect(addr.port).toBeGreaterThan(0);
      await expect(startServer({ port: addr.port })).rejects.toThrow(
        /EADDRINUSE/,
      );
    } finally {
      await new Promise<void>((r) => s.close(() => r()));
    }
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

  it("loadEnvFileIfExists populates unset vars without overriding existing env", () => {
    const dir = mkdtempSync(join(tmpdir(), "dm-env-"));
    const envPath = join(dir, ".env");
    writeFileSync(
      envPath,
      "DM_TEST_UNSET=from-file\nDM_TEST_EXISTING=from-file\n",
    );
    delete process.env.DM_TEST_UNSET;
    process.env.DM_TEST_EXISTING = "from-process";
    try {
      loadEnvFileIfExists(envPath);
      expect(process.env.DM_TEST_UNSET).toBe("from-file");
      expect(process.env.DM_TEST_EXISTING).toBe("from-process");
    } finally {
      delete process.env.DM_TEST_UNSET;
      delete process.env.DM_TEST_EXISTING;
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("loadEnvFileIfExists ignores missing env files", () => {
    const dir = mkdtempSync(join(tmpdir(), "dm-env-missing-"));
    try {
      expect(() => loadEnvFileIfExists(join(dir, ".env"))).not.toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("loadEnvFileIfExists rethrows non-ENOENT errors", () => {
    const dir = mkdtempSync(join(tmpdir(), "dm-env-dir-"));
    try {
      expect(() => loadEnvFileIfExists(dir)).toThrow(Error);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
