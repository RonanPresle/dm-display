import { describe, expect, it } from "vitest";
import { scanDataDir } from "./scanner.ts";

describe("scanDataDir", () => {
  it("returns an error when DATA_DIR is undefined or blank", async () => {
    const expected = { ok: false, error: "DATA_DIR is not configured" };
    expect(await scanDataDir(undefined)).toEqual(expected);
    expect(await scanDataDir("")).toEqual(expected);
    expect(await scanDataDir("   ")).toEqual(expected);
  });
});
