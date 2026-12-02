import type { TalentRecord } from "@dm-display/shared";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TalentsView } from "./TalentsView";

describe("TalentsView", () => {
  it("renders empty state when no talents exist", () => {
    const talents: TalentRecord[] = [];
    render(
      <TalentsView
        talents={talents}
        language="fr"
        onLanguageChange={vi.fn()}
      />,
    );
    expect(
      screen.getByText(
        "No talents found in DATA_DIR/talents. Add a .json file and click Refresh.",
      ),
    ).toBeVisible();
  });
});
