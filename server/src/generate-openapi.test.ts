import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { openApiText } from "@dm-display/shared/openapi";
import { OPENAPI_FILE } from "./generate-openapi.ts";

describe("committed openapi.json", () => {
  it("matches the operations module (run `pnpm generate:openapi`)", async () => {
    expect(await readFile(OPENAPI_FILE, "utf8")).toBe(openApiText());
  });
});
