// @vitest-environment node
import { build } from "vite";
import { describe, expect, it } from "vitest";

async function buildCssOutput(): Promise<string | undefined> {
  const result = await build({
    logLevel: "silent",
    build: { write: false },
  });
  const outputs = Array.isArray(result)
    ? result
    : "output" in result
      ? [result]
      : [];
  for (const output of outputs) {
    for (const chunk of output.output) {
      if (
        chunk.type === "asset" &&
        chunk.fileName.endsWith(".css") &&
        typeof chunk.source === "string"
      ) {
        return chunk.source;
      }
    }
  }
  return undefined;
}

describe("web Tailwind stylesheet build", () => {
  it("emits a compiled CSS bundle with dark base styling", async () => {
    const css = await buildCssOutput();
    expect(css).toBeDefined();
    expect(css).toMatch(/color-scheme:\s*dark/);
  });
});
