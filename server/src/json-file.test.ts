import { describe, expect, it } from "vitest";
import { InvalidJsonError, parseJson } from "./json-file.ts";

const locate = (text: string) => {
  try {
    parseJson(text);
  } catch (e) {
    if (e instanceof InvalidJsonError) return [e.line, e.column];
    throw e;
  }
  throw new Error("expected invalid JSON");
};

describe("parseJson", () => {
  it("parses valid JSON", () => {
    expect(parseJson('{ "a": [1, true, null, "x\\"y"] }')).toEqual({
      a: [1, true, null, 'x"y'],
    });
  });

  it("locates a syntax error by 1-based line and column", () => {
    expect(locate('{\n  "a": 1,\n  "b" 2\n}')).toEqual([3, 7]);
  });

  it("locates a truncated document just past its last character", () => {
    expect(locate('[\n  "a",\n')).toEqual([3, 1]);
    expect(locate("{")).toEqual([1, 2]);
  });

  it("locates bad tokens inside literals, numbers and strings", () => {
    expect(locate("[tru]")).toEqual([1, 5]);
    expect(locate("[01]")).toEqual([1, 3]);
    expect(locate('["a\tb"]')).toEqual([1, 4]);
    expect(locate('["\\q"]')).toEqual([1, 3]);
    expect(locate("[1,]")).toEqual([1, 4]);
    expect(locate("{} x")).toEqual([1, 4]);
  });
});
