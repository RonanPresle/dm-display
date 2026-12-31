import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Conflict } from "../hooks/useEntryEditor";
import { LanguageContext } from "../i18n/useCatalog";
import { EditorPanel } from "./EditorPanel";

const frame = (p: { dirty?: boolean; conflict?: Conflict | null }) => {
  const onClose = vi.fn<() => void>();
  const view = (conflict: Conflict | null) => (
    <LanguageContext value="en">
      <EditorPanel
        wide={false}
        ref={null}
        title="Edit"
        active
        onClose={onClose}
        onSave={() => {}}
        canSave
        saving={false}
        dirty={p.dirty ?? false}
        error={null}
        conflict={conflict}
        deletion={null}
      >
        form
      </EditorPanel>
    </LanguageContext>
  );
  const { rerender } = render(view(p.conflict ?? null));
  return { onClose, rerender: (c: Conflict | null) => rerender(view(c)) };
};
const click = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));
const discardPrompt = () =>
  screen.queryByRole("alertdialog", { name: "Discard your changes?" });

const staleSave = (): Conflict => ({
  write: "save",
  dismiss: vi.fn<() => void>(),
  reload: vi.fn<() => void>(),
  overwrite: vi.fn<() => void>(),
});

describe("EditorPanel", () => {
  it.each(["Cancel", "Close"])("closes a clean editor on %s", async (name) => {
    const { onClose } = frame({});
    await click(name);
    expect(onClose).toHaveBeenCalledOnce();
    expect(discardPrompt()).toBeNull();
  });

  it.each(["Cancel", "Close"])("asks before %s drops changes", async (name) => {
    const { onClose } = frame({ dirty: true });
    await click(name);
    expect(onClose).not.toHaveBeenCalled();
    expect(discardPrompt()).toBeVisible();
    expect(screen.getByRole("button", { name: "Keep editing" })).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });

  it("keeps the editor open on Keep editing", async () => {
    const { onClose } = frame({ dirty: true });
    await click("Cancel");
    await click("Keep editing");
    expect(discardPrompt()).toBeNull();
    expect(screen.getByRole("dialog")).toHaveFocus();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes on Discard", async () => {
    const { onClose } = frame({ dirty: true });
    await click("Cancel");
    await click("Discard");
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("asks about the changes in place of the stale-save prompt", async () => {
    const conflict = staleSave();
    const { rerender } = frame({ dirty: true, conflict });
    // As the save path does: a dismissed conflict is gone.
    vi.mocked(conflict.dismiss).mockImplementation(() => rerender(null));
    await click("Close");
    expect(conflict.dismiss).toHaveBeenCalledOnce();
    expect(screen.getAllByRole("alertdialog")).toEqual([discardPrompt()]);
    expect(screen.getByRole("button", { name: "Keep editing" })).toHaveFocus();
  });

  it("gives way to a stale save answered while it asks", async () => {
    const { rerender } = frame({ dirty: true });
    await click("Cancel");
    rerender(staleSave());
    expect(discardPrompt()).toBeNull();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    rerender(null);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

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
          wide={false}
          ref={null}
          title="Edit"
          active
          onClose={() => {}}
          onSave={() => {}}
          canSave
          saving={false}
          dirty={false}
          error={null}
          conflict={conflict}
          deletion={null}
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
