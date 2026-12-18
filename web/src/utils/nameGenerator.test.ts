import { describe, expect, it } from "vitest";
import {
  BATCH_SIZE,
  generateNames,
  type NameSection,
  type PersonSection,
  type SingleSection,
} from "./nameGenerator";

function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function firstThen(first: number, rest: () => number): () => number {
  let used = false;
  return () => {
    if (used) return rest();
    used = true;
    return first;
  };
}

const firstF = [
  "Anna",
  "Berthe",
  "Clara",
  "Dora",
  "Edith",
  "Flora",
  "Gina",
  "Hana",
];
const firstM = [
  "Abel",
  "Bruno",
  "Cyril",
  "David",
  "Emile",
  "Felix",
  "Gaston",
  "Hugo",
];
const last = ["Martin", "Bernard", "Petit", "Durand", "Leroy", "Moreau"];

const person: PersonSection = {
  kind: "person",
  first: { F: firstF, M: firstM },
  last,
};
const single: SingleSection = {
  kind: "single",
  names: [
    "Pistache",
    "Croc",
    "Noisette",
    "Biscotte",
    "Moka",
    "Rex",
    "Tigre",
    "Plume",
    "Pepito",
    "Bob",
    "Zoe",
    "Lune",
  ],
};

function split(text: string): { first: string; last: string } {
  const [first = "", ...rest] = text.split(" ");
  return { first, last: rest.join(" ") };
}

describe("generateNames", () => {
  it.each<[string, NameSection]>([
    ["person", person],
    ["single", single],
  ])(
    "returns a batch of ten distinct names for a %s section",
    (_label, section) => {
      for (const choice of ["all", "F", "M"] as const) {
        for (let seed = 1; seed <= 25; seed++) {
          const names = generateNames(section, choice, seeded(seed));
          expect(names).toHaveLength(BATCH_SIZE);
          expect(new Set(names.map((n) => n.text)).size).toBe(BATCH_SIZE);
        }
      }
    },
  );

  it("builds a person name from a first name of the chosen gender and a last name", () => {
    const females = generateNames(person, "F", seeded(3));
    for (const name of females) {
      const { first, last: lastName } = split(name.text);
      expect(firstF).toContain(first);
      expect(last).toContain(lastName);
      expect(name.gender).toBe("F");
    }
    const males = generateNames(person, "M", seeded(4));
    for (const name of males) {
      expect(firstM).toContain(split(name.text).first);
      expect(name.gender).toBe("M");
    }
  });

  it("draws each gender at random with Tous and reports it with the name", () => {
    const names = generateNames(person, "all", seeded(7));
    expect(names.some((n) => n.gender === "F")).toBe(true);
    expect(names.some((n) => n.gender === "M")).toBe(true);
    for (const name of names) {
      const first = split(name.text).first;
      expect(name.gender === "F" ? firstF : firstM).toContain(first);
    }
  });

  it("picks the female half of the draw below 0.5 and the male half from 0.5 up", () => {
    const low = generateNames(person, "all", firstThen(0.49, seeded(5)));
    expect(low[0]?.gender).toBe("F");
    const high = generateNames(person, "all", firstThen(0.5, seeded(5)));
    expect(high[0]?.gender).toBe("M");
  });

  it("ignores gender for a single-name section and reports none", () => {
    for (const choice of ["all", "F", "M"] as const) {
      const names = generateNames(single, choice, seeded(9));
      for (const name of names) {
        expect(single.names).toContain(name.text);
        expect(name.gender).toBeNull();
      }
    }
  });

  it("fails loudly when the section cannot give ten distinct names", () => {
    const tiny: SingleSection = { kind: "single", names: ["A", "B", "C"] };
    expect(() => generateNames(tiny, "all", seeded(1))).toThrow(Error);
  });
});
