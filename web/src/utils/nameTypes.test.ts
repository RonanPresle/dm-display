import { describe, expect, it } from "vitest";
import { availableNameTypes } from "./nameTypes";

const SINGLE = { kind: "single", names: ["x"] } as const;

describe("availableNameTypes", () => {
  it("lists the types in the drawer order, whatever the data order", () => {
    expect(
      availableNameTypes({ pet: SINGLE, dwarf: SINGLE, human: SINGLE }),
    ).toEqual(["human", "dwarf", "pet"]);
  });

  it("skips types with no data and ignores unknown ones", () => {
    expect(availableNameTypes({ robot: SINGLE, mystery: SINGLE })).toEqual([
      "robot",
    ]);
    expect(availableNameTypes({})).toEqual([]);
  });
});
