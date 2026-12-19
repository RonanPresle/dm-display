import type { OfficialBook, TalentRecord } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { sortTalents, talentSourceLabel } from "./talentDisplay";

const mk = (id: string, tier: number, name: TalentRecord["name"]) =>
  ({ id, tier, name, description: "D" }) as TalentRecord;

describe("talentDisplay", () => {
  it("sorts by tier, name in the screen Language, and id without mutating", () => {
    const t2 = mk("t2", 2, "A");
    const z = mk("b-id", 1, { fr: "Zèbre", en: "Alpha" });
    const a = mk("a-id", 1, { fr: "Zèbre", en: "Bravo" });
    const input = [t2, z, a];
    const ids = (l: "fr" | "en") => sortTalents(input, l).map((t) => t.id);
    expect(ids("fr")).toEqual(["a-id", "b-id", "t2"]);
    expect(ids("en")).toEqual(["b-id", "a-id", "t2"]);
    expect(input.map((t) => t.id)).toEqual(["t2", "b-id", "a-id"]);
  });

  it("sorts accented French names with their base letter", () => {
    const input = [
      mk("force", 1, "Force"),
      mk("ecrasement", 1, { fr: "Écrasement", en: "Crush" }),
      mk("dague", 1, "Dague"),
    ];
    const ids = sortTalents(input, "fr").map((t) => t.id);
    expect(ids).toEqual(["dague", "ecrasement", "force"]);
  });

  it("labels an Official talent's book, but a Custom label as written", () => {
    const books = {
      core: "Core Rulebook",
      "expanded-players-guide": "EPG",
      "realms-of-terrinoth": "RoT",
      "lesser-evils": "LE",
      "shadow-of-the-beanstalk": "SotB",
      "talents-expanded": "TE",
    } satisfies Record<OfficialBook, string>;
    const label = (source: string, isCustom: boolean) =>
      talentSourceLabel({ source, isCustom }, books);
    expect(label("core", false)).toBe("Core Rulebook");
    expect(label("core", true)).toBe("core");
    expect(label("My notes", false)).toBe("My notes");
  });
});
