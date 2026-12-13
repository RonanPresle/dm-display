import { readdir, readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { dataFileSchemas } from "@dm-display/shared";
import { SCHEMAS_DIR } from "./generate-schemas.ts";

const parse = (text: string): unknown => JSON.parse(text);
const byName = (files: { name: string }[]) => files.map((f) => f.name).sort();

describe("committed JSON Schemas", () => {
  it("match the zod schemas (run `pnpm generate:schemas`)", async () => {
    const files = dataFileSchemas();
    expect((await readdir(SCHEMAS_DIR)).sort()).toEqual(byName(files));
    const committed = await Promise.all(
      files.map(async ({ name }) => ({
        name,
        text: await readFile(`${SCHEMAS_DIR}/${name}`, "utf8"),
      })),
    );
    expect(committed).toEqual(files);
  });

  it("let NPC, rule and critical injury files name their schema", () => {
    const files = new Map(dataFileSchemas().map((f) => [f.name, f.text]));
    for (const name of [
      "npc.schema.json",
      "rules.schema.json",
      "critical-injuries.schema.json",
    ])
      expect(parse(files.get(name) ?? "{}")).toMatchObject({
        type: "object",
        properties: { $schema: { type: "string" } },
      });
  });

  it("describe what authors write, not what the app reads", () => {
    const music = dataFileSchemas().find((f) => f.name === "music.schema.json");
    expect(parse(music?.text ?? "{}")).toMatchObject({
      type: "object",
      required: ["entries"],
      properties: {
        $schema: { type: "string" },
        entries: { type: "array", items: { required: ["title", "url"] } },
      },
    });
  });
});
