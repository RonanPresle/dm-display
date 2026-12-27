import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { API_TYPES_FILE, generateApiTypes } from "./generate-api-types.ts";

describe("committed API types", () => {
  // Runs the real generator: `pnpm dlx` downloads it on a cold cache.
  it("match openapi.json (run `pnpm generate:api-types`)", async () => {
    const dir = await mkdtemp(join(tmpdir(), "api-types-"));
    try {
      const fresh = join(dir, "schema.d.ts");
      await generateApiTypes(fresh);
      expect(await readFile(API_TYPES_FILE, "utf8")).toBe(
        await readFile(fresh, "utf8"),
      );
    } finally {
      await rm(dir, { recursive: true });
    }
  }, 120_000);
});
