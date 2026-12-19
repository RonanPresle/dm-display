import { describe, expect, it } from "vitest";
import { referencesOpen } from "./scenarioReferences";

describe("referencesOpen", () => {
  it("uses the stored choice on a wide screen, shown by default", () => {
    expect(referencesOpen(null, true, false)).toBe(true);
    expect(referencesOpen(false, true, true)).toBe(false);
  });

  it("ignores the stored choice below 1200px", () => {
    expect(referencesOpen(true, false, false)).toBe(false);
    expect(referencesOpen(false, false, true)).toBe(true);
  });
});
