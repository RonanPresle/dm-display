import { describe, expect, it } from "vitest";
import {
  countUnresolved,
  referenceTypes,
  searchReferences,
  type PickerReference,
  type ReferenceType,
} from "./referencePicker";

const entry = (
  type: ReferenceType,
  id: string,
  name: string,
  otherName = "",
): PickerReference => ({ type, id, name, otherName, description: "" });

const references = [
  entry("talents", "parade", "Parade", "Parry"),
  entry("states", "chancelant", "Chancelant", "Staggered"),
  entry("states", "a-terre", "À terre", "Prone"),
  entry("npcs", "garde", "Garde"),
];

const ids = (query: string, filter: ReferenceType | "all" = "all") =>
  searchReferences(references, query, filter, "fr").map((r) => r.id);

describe("searchReferences", () => {
  it("never lists an unlisted entry, which still resolves", () => {
    const hidden: PickerReference = {
      ...entry("illustrations", "far", "Far"),
      unlisted: true,
    };
    expect(searchReferences([hidden], "", "all", "fr")).toEqual([]);
    expect(referenceTypes([hidden])).toEqual([]);
    expect(countUnresolved("[[illustrations:far]]", [hidden])).toBe(0);
  });

  it("lists the World's entries first, then by name", () => {
    expect(ids("")).toEqual(["garde", "a-terre", "chancelant", "parade"]);
  });

  it("finds by either Language's name, ignoring accents", () => {
    expect(ids("stagg")).toEqual(["chancelant"]);
    expect(ids("a ter")).toEqual(["a-terre"]);
  });

  it("puts a word starting with the query first", () => {
    expect(ids("par")).toEqual(["parade"]);
    expect(ids("ar")).toEqual(["garde", "parade"]);
    expect(ids("pr")).toEqual(["a-terre"]);
  });

  it("keeps to the filtered type", () => {
    expect(ids("", "states")).toEqual(["a-terre", "chancelant"]);
  });

  it.each([
    [0, 0],
    [50, 50],
    [51, 50],
    [100, 50],
  ])("offers at most 50 of %i matches", (held, shown) => {
    const many = Array.from({ length: held }, (_, i) =>
      entry("states", `s${i}`, `State ${i}`),
    );
    expect(searchReferences(many, "", "all", "en")).toHaveLength(shown);
  });

  it("offers only the types it holds", () => {
    expect(referenceTypes(references)).toEqual(["npcs", "states", "talents"]);
  });
});

describe("countUnresolved", () => {
  it("counts unknown ids and types once each, not code spans", () => {
    const text =
      "[[states:chancelant]] [[npcs:garde]] [[states:x]] [[states:x|y]] [[foo:bar]] `[[states:z]]`";
    expect(countUnresolved(text, references)).toBe(2);
  });
});
