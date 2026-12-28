import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Conflict } from "../hooks/useEntryEditor";
import { LanguageContext } from "../i18n/useCatalog";
import { EditorPanel } from "./EditorPanel";

describe("EditorPanel", () => {
  it("words the prompt of a stale delete on the delete", async () => {
    const conflict: Conflict = {
      write: "delete",
      dismiss: vi.fn<() => void>(),
      reload: vi.fn<() => void>(),
      overwrite: vi.fn<() => void>(),
    };
    render(
      <LanguageContext value="en">
        <EditorPanel
          title="Edit"
          active
          onClose={() => {}}
          onSave={() => {}}
          canSave
          error={null}
          conflict={conflict}
        >
          form
        </EditorPanel>
      </LanguageContext>,
    );
    const prompt = screen.getByRole("alertdialog");
    expect(prompt).toHaveAccessibleDescription(
      "Reload shows the file’s version and drops your changes. Delete anyway removes those changes too.",
    );
    await userEvent.click(
      within(prompt).getByRole("button", { name: "Delete anyway" }),
    );
    expect(conflict.overwrite).toHaveBeenCalledOnce();
  });
});
