import { describe, expect, it } from "vitest";
import { parseQuantity } from "./npcQuantity";

describe("parseQuantity", () => {
  it.each([
    ["1", 1],
    [" 7 ", 7],
    ["20", 20],
  ])("accepts %j", (text, n) => {
    expect(parseQuantity(text)).toBe(n);
  });

  it.each(["", "0", "21", "-2", "1.5", "1e1", "abc", "99999999999999999999"])(
    "rejects %j",
    (text) => {
      expect(parseQuantity(text)).toBeNull();
    },
  );
});
