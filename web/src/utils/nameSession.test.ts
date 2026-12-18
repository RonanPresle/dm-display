import { describe, expect, it } from "vitest";
import { NAME_TYPES } from "../data/names";
import type { NameSection } from "./nameGenerator";
import {
  initialNameSession,
  pickGender,
  pickType,
  regenerate,
} from "./nameSession";

const range = (prefix: string, n: number) =>
  Array.from({ length: n }, (_, i) => `${prefix}${i}`);

const SECTIONS: Record<string, NameSection> = {
  human: {
    kind: "person",
    first: { F: range("Fa", 30), M: range("Mo", 30) },
    last: range("Nom", 30),
  },
  pet: { kind: "single", names: range("Pet", 30) },
};

let n = 0;
const random = () => (n++ * 0.137) % 1;

describe("name session", () => {
  it("starts on the first type, every gender, with no batch", () => {
    expect(initialNameSession(SECTIONS)).toEqual({
      type: "human",
      choice: "all",
      names: [],
    });
  });

  it("starts without a type when no data exists", () => {
    expect(initialNameSession({}).type).toBeUndefined();
  });

  it("regenerate makes ten names and keeps type and gender", () => {
    const next = regenerate(initialNameSession(SECTIONS), SECTIONS, random);
    expect(next.names).toHaveLength(10);
    expect([next.type, next.choice]).toEqual(["human", "all"]);
  });

  it("regenerate does nothing without a type", () => {
    const start = initialNameSession({});
    expect(regenerate(start, {}, random)).toBe(start);
  });

  it("changing the type makes a new batch of that type", () => {
    const next = pickType(
      initialNameSession(SECTIONS),
      SECTIONS,
      "pet",
      random,
    );
    expect(next.type).toBe("pet");
    expect(next.names).toHaveLength(10);
    for (const n of next.names) expect(n.text.fr).toMatch(/^Pet\d+$/);
  });

  it("changing the gender makes a new batch of that gender", () => {
    const next = pickGender(
      initialNameSession(SECTIONS),
      SECTIONS,
      "F",
      random,
    );
    expect(next.choice).toBe("F");
    for (const n of next.names) expect(n.text.fr).toMatch(/^Fa\d+ Nom\d+$/);
  });
});

describe("name session with a deity batch", () => {
  it("keeps both epithet forms in one batch", () => {
    const sections = { deity: NAME_TYPES.deity };
    const start = initialNameSession(sections);
    const first = regenerate(start, sections, random).names[0]?.text;
    expect(first?.en).toContain(" of ");
    expect(first?.fr).not.toContain(" of ");
  });
});
