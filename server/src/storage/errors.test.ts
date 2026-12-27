import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { errCode, errMsg } from "./errors.ts";

describe("errCode", () => {
  it("reads the code of a Node system error", async () => {
    const err: unknown = await readFile("/nonexistent/dm-display").catch(
      (e: unknown) => e,
    );
    expect(errCode(err)).toBe("ENOENT");
  });

  it("returns undefined for values without a string code", () => {
    expect(errCode(new Error("boom"))).toBeUndefined();
    expect(errCode({ code: "ENOENT" })).toBeUndefined();
    expect(
      errCode(Object.assign(new Error("x"), { code: 42 })),
    ).toBeUndefined();
  });
});

describe("errMsg", () => {
  it("uses the message of an Error and stringifies anything else", () => {
    expect(errMsg(new Error("boom"))).toBe("boom");
    expect(errMsg("plain")).toBe("plain");
  });
});
