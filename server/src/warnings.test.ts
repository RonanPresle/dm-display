import { describe, expect, it } from "vitest";
import {
  musicEntrySchema,
  portraitPathSchema,
  ruleFileSchema,
  talentSchema,
} from "@dm-display/shared";
import { fileWarning, schemaWarnings } from "./warnings.ts";

const issuesOf = <E>(r: { success: true } | { success: false; error: E }) => {
  if (r.success) throw new Error("expected a schema failure");
  return r.error;
};
const w = (code: string, params: object) => ({ path: "p", code, params });

describe("schemaWarnings", () => {
  it("maps zod issues to generic codes with the dotted field path", () => {
    const entries = [{ id: 3, name: "", description: "d" }];
    const r = issuesOf(ruleFileSchema.safeParse({ entries }));
    expect(schemaWarnings("p", r, [])).toEqual([
      w("invalidType", { field: "entries.0.id" }),
      w("tooSmall", { field: "entries.0.name" }),
    ]);
  });

  it("gives a root that is not an object its own code, not an empty field", () => {
    for (const root of [null, "x", 3]) {
      const r = issuesOf(ruleFileSchema.safeParse(root));
      expect(schemaWarnings("p", r, [])).toEqual([w("fileNotObject", {})]);
    }
  });

  it("prefixes the field with the position of the entry in its file", () => {
    const r = issuesOf(talentSchema.safeParse({ id: "x" }));
    expect(schemaWarnings("p", r, [2])).toContainEqual(
      w("invalidType", { field: "2.tier" }),
    );
  });

  it("gives business checks inside a schema their own code", () => {
    const dup = { id: "a", name: "A", description: "d" };
    const rules = ruleFileSchema.safeParse({ entries: [dup, dup] });
    const music = musicEntrySchema.safeParse({ title: "T", url: "nope" });
    const npc = portraitPathSchema.safeParse("../x.png");
    expect([
      ...schemaWarnings("p", issuesOf(rules), []),
      ...schemaWarnings("p", issuesOf(music), [1]),
      ...schemaWarnings("p", issuesOf(npc), []),
    ]).toEqual([
      w("duplicateRuleId", { field: "entries.1.id", id: "a" }),
      w("invalidYoutubeUrl", { field: "1.url" }),
      w("unsafePortrait", { field: "" }),
    ]);
  });

  it("lists unrecognized keys and falls back to invalidField", () => {
    const issues = [
      { code: "unrecognized_keys", path: ["stats"], keys: ["a", "b"] },
      { code: "invalid_union", path: ["skills", 0] },
      { code: "custom", path: ["x"], params: { code: "madeUp" } },
    ];
    expect(schemaWarnings("p", { issues }, [])).toEqual([
      w("unrecognizedKeys", { field: "stats", keys: "a, b" }),
      w("invalidField", { field: "skills.0" }),
      w("invalidField", { field: "x" }),
    ]);
  });
});

describe("fileWarning", () => {
  const sysErr = (code: string) => Object.assign(new Error("boom"), { code });

  it("names the errno of a read failure, not its message", () => {
    expect([
      fileWarning("p", sysErr("EIO")),
      fileWarning("p", sysErr("EPERM")),
      fileWarning("p", new Error("no code")),
    ]).toEqual([
      w("readError", { errno: "EIO" }),
      w("readDenied", {}),
      w("readError", { errno: "unknown" }),
    ]);
  });
});
