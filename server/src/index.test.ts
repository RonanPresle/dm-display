import { describe, expect, it } from "vitest";
import { DEFAULT_PORT, HOST, parsePort } from "./index.ts";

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
});
