import { NAME_TYPES } from "../data/names";
import { describe, expect, it } from "vitest";
import {
  BATCH_SIZE,
  generateNames,
  type NameSection,
  type PersonSection,
  type SingleSection,
  type SyllableSection,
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
          const names = generateNames(section, choice, seeded(seed), "fr");
          expect(names).toHaveLength(BATCH_SIZE);
          expect(new Set(names.map((n) => n.text)).size).toBe(BATCH_SIZE);
        }
      }
    },
  );

  it("builds a person name from a first name of the chosen gender and a last name", () => {
    const females = generateNames(person, "F", seeded(3), "fr");
    for (const name of females) {
      const { first, last: lastName } = split(name.text);
      expect(firstF).toContain(first);
      expect(last).toContain(lastName);
      expect(name.gender).toBe("F");
    }
    const males = generateNames(person, "M", seeded(4), "fr");
    for (const name of males) {
      expect(firstM).toContain(split(name.text).first);
      expect(name.gender).toBe("M");
    }
  });

  it("draws each gender at random with Tous and reports it with the name", () => {
    const names = generateNames(person, "all", seeded(7), "fr");
    expect(names.some((n) => n.gender === "F")).toBe(true);
    expect(names.some((n) => n.gender === "M")).toBe(true);
    for (const name of names) {
      const first = split(name.text).first;
      expect(name.gender === "F" ? firstF : firstM).toContain(first);
    }
  });

  it("picks the female half of the draw below 0.5 and the male half from 0.5 up", () => {
    const low = generateNames(person, "all", firstThen(0.49, seeded(5)), "fr");
    expect(low[0]?.gender).toBe("F");
    const high = generateNames(person, "all", firstThen(0.5, seeded(5)), "fr");
    expect(high[0]?.gender).toBe("M");
  });

  it("ignores gender for a single-name section and reports none", () => {
    for (const choice of ["all", "F", "M"] as const) {
      const names = generateNames(single, choice, seeded(9), "fr");
      for (const name of names) {
        expect(single.names).toContain(name.text);
        expect(name.gender).toBeNull();
      }
    }
  });

  it("fails loudly when the section cannot give ten distinct names", () => {
    const tiny: SingleSection = { kind: "single", names: ["A", "B", "C"] };
    expect(() => generateNames(tiny, "all", seeded(1), "fr")).toThrow(Error);
  });
});

const syllable: SyllableSection = {
  kind: "syllable",
  prefixes: ["Ael", "Cal", "Eri", "Fen", "Gal", "Ila", "Lor", "Mir"],
  middles: ["a", "ë", "i", "ri", "lo", ""],
  endings: { F: ["wen", "ïel", "ia"], M: ["dor", "ion", "ril"] },
  tails: ["thul", "zak"],
  tailChance: 0.5,
  blocklist: ["Aelaia"],
};

describe("generateNames for a syllable section", () => {
  it("builds each name from the parts and follows the chosen gender", () => {
    for (const gender of ["F", "M"] as const) {
      for (const name of generateNames(syllable, gender, seeded(11), "fr")) {
        expect(name.gender).toBe(gender);
        const stem = name.text.replace(/'.*$/, "");
        const other = gender === "F" ? "M" : "F";
        expect(syllable.endings[gender].some((e) => stem.endsWith(e))).toBe(
          true,
        );
        expect(syllable.endings[other].some((e) => stem.endsWith(e))).toBe(
          false,
        );
      }
    }
  });

  it("adds the tail only when the roll is under the tail chance", () => {
    // gender forced: draws are prefix, middle, ending, tail roll, tail pick
    const names = generateNames(
      syllable,
      "F",
      sequence([0, 0, 0, 0.49, 0, 0, 0, 0, 0.5], seeded(8)),
      "fr",
    );
    expect(names[0]?.text).toBe("Aelawen'thul");
    expect(names[1]?.text).toBe("Aelawen");
  });

  it("never yields a blocklisted name, even when the parts force it", () => {
    // prefix 0 (Ael), middle 0 (a), ending 2 (ia), no tail → "Aelaia", then fall back
    const forced = sequence([0, 0, 0.99, 0.99], seeded(6));
    const names = generateNames(syllable, "F", forced, "fr");
    expect(names.map((n) => n.text)).not.toContain("Aelaia");
    expect(names).toHaveLength(BATCH_SIZE);
  });
});

function sequence(values: number[], rest: () => number): () => number {
  let i = 0;
  return () => values[i++] ?? rest();
}

describe("elf, demon and angel names", () => {
  it.each(["elf", "demon", "angel"] as const)(
    "%s yields ten distinct names for every gender choice",
    (id) => {
      for (const choice of ["all", "F", "M"] as const) {
        for (let seed = 1; seed <= 25; seed++) {
          const names = generateNames(
            NAME_TYPES[id],
            choice,
            seeded(seed),
            "fr",
          );
          expect(new Set(names.map((n) => n.text)).size).toBe(BATCH_SIZE);
          for (const n of names) {
            expect(n.gender).toBe(choice === "all" ? n.gender : choice);
            expect(n.gender).not.toBeNull();
          }
        }
      }
    },
  );

  it("elf names keep their diacritics", () => {
    const all = Array.from({ length: 40 }, (_, s) =>
      generateNames(NAME_TYPES.elf, "all", seeded(s + 1), "fr").map(
        (n) => n.text,
      ),
    ).flat();
    expect(all.some((t) => /[ëïé]/.test(t))).toBe(true);
  });

  it("demon names sometimes, not always, carry an apostrophe tail", () => {
    const all = Array.from({ length: 20 }, (_, s) =>
      generateNames(NAME_TYPES.demon, "all", seeded(s + 1), "fr").map(
        (n) => n.text,
      ),
    ).flat();
    expect(all.some((t) => t.includes("'"))).toBe(true);
    expect(all.some((t) => !t.includes("'"))).toBe(true);
  });

  it.each(["elf", "demon", "angel"] as const)(
    "%s endings follow the chosen gender",
    (id) => {
      const { endings, tails } = NAME_TYPES[id];
      for (const gender of ["F", "M"] as const) {
        for (const n of generateNames(
          NAME_TYPES[id],
          gender,
          seeded(5),
          "fr",
        )) {
          const stem = tails.reduce(
            (t, tail) => t.replace(`'${tail}`, ""),
            n.text,
          );
          expect(endings[gender].some((e) => stem.endsWith(e))).toBe(true);
        }
      }
    },
  );
});

describe("deity names", () => {
  const deity = NAME_TYPES.deity;
  const firsts = (g: "F" | "M") => deity.first[g];

  it("returns ten distinct names per gender in both Languages", () => {
    for (const language of ["fr", "en"] as const) {
      for (const choice of ["all", "F", "M"] as const) {
        for (let seed = 1; seed <= 25; seed++) {
          const names = generateNames(deity, choice, seeded(seed), language);
          expect(names).toHaveLength(BATCH_SIZE);
          expect(new Set(names.map((n) => n.text)).size).toBe(BATCH_SIZE);
        }
      }
    }
  });

  it("uses the gendered name list and reports the gender", () => {
    for (const gender of ["F", "M"] as const) {
      for (const n of generateNames(deity, gender, seeded(2), "fr")) {
        expect(n.gender).toBe(gender);
        expect(firsts(gender)).toContain(n.text.split(" ")[0]);
      }
    }
  });

  it("keeps the name part identical in French and English", () => {
    const fr = generateNames(deity, "all", seeded(6), "fr");
    const en = generateNames(deity, "all", seeded(6), "en");
    expect(en.map((n) => n.text.split(" ")[0])).toEqual(
      fr.map((n) => n.text.split(" ")[0]),
    );
    expect(en.map((n) => n.gender)).toEqual(fr.map((n) => n.gender));
  });

  it("translates the epithet to follow the Language", () => {
    const fr = generateNames(deity, "all", seeded(6), "fr");
    const en = generateNames(deity, "all", seeded(6), "en");
    expect(fr.every((n) => /\s(des?|du|de la|de l')\s?/.test(n.text))).toBe(
      true,
    );
    expect(en.every((n) => /\sof\s/.test(n.text))).toBe(true);
    expect(en.map((n) => n.text)).not.toEqual(fr.map((n) => n.text));
  });
});

describe("robot names", () => {
  const robot = NAME_TYPES.robot;

  it("returns ten distinct names with no gender, whatever the choice", () => {
    for (const choice of ["all", "F", "M"] as const) {
      for (let seed = 1; seed <= 25; seed++) {
        const names = generateNames(robot, choice, seeded(seed), "fr");
        expect(names).toHaveLength(BATCH_SIZE);
        expect(new Set(names.map((n) => n.text)).size).toBe(BATCH_SIZE);
        for (const n of names) expect(n.gender).toBeNull();
      }
    }
  });

  it("makes codes, some with a quoted nickname", () => {
    const all = Array.from({ length: 30 }, (_, s) =>
      generateNames(robot, "all", seeded(s + 1), "fr").map((n) => n.text),
    ).flat();
    const code = /^(?:[A-Z]{2}-\d{1,3}|Unité \d{1,3})(?: « [^»]+ »)?$/;
    for (const t of all) expect(t).toMatch(code);
    expect(all.some((t) => t.includes("«"))).toBe(true);
    expect(all.some((t) => !t.includes("«"))).toBe(true);
  });

  it("is the same in both Languages", () => {
    expect(generateNames(robot, "all", seeded(3), "en")).toEqual(
      generateNames(robot, "all", seeded(3), "fr"),
    );
  });
});
