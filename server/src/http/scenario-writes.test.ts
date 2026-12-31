import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { writeServer } from "./test/write-server.ts";

const { text, send } = writeServer();

const one = "/api/worlds/eldoria/scenario";
const file = "worlds/eldoria/scenario.md";

const read = () => send("getScenario", "GET", one);

describe("Scenario reads", () => {
  it("gives the hash of the file's bytes as ETag", async () => {
    const hash = createHash("sha256")
      .update(await text(file))
      .digest("hex");
    expect((await read()).headers.get("etag")).toBe(`"${hash}"`);
  });
});
