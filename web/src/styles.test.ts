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
  it("defines the light palette on :root and the dark palette under data-theme", async () => {
    const css = await buildCssOutput();
    expect(css).toMatch(/:root[^}]*--color-bg:\s*#f3f2f2/);
    expect(css).toMatch(
      /\[data-theme=["']?dark["']?\][^}]*--color-bg:\s*#1a1816/,
    );
    expect(css).toMatch(
      /\[data-theme=["']?dark["']?\][^}]*color-scheme:\s*dark/,
    );
  });

  it("styles body and headings from the tokens", async () => {
    const css = await buildCssOutput();
    expect(css).toMatch(/body\s*\{[^}]*background-color:\s*var\(--color-bg\)/);
    expect(css).toMatch(/body\s*\{[^}]*color:\s*var\(--color-text\)/);
    expect(css).toMatch(/body\s*\{[^}]*font-family:\s*var\(--font-body\)/);
    expect(css).toMatch(/h1[^{]*\{[^}]*font-family:\s*var\(--font-heading\)/);
    expect(css).toMatch(
      /\.rounded-md\s*\{[^}]*border-radius:\s*var\(--radius-md\)/,
    );
    expect(css).toMatch(
      /:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--color-accent\)/,
    );
  });

  it("bundles Cormorant Garamond and Lora without fetching Google Fonts", async () => {
    const css = await buildCssOutput();
    for (const family of ["Cormorant Garamond", "Lora"]) {
      expect(css).toMatch(
        new RegExp(`@font-face\\s*\\{[^}]*font-family:\\s*["']?${family}`),
      );
    }
    expect(css).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
  });
});
