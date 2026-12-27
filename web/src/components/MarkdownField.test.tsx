import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { OverlayStackContext, useOverlayStack } from "../hooks/useOverlay";
import { useShellShortcuts } from "../hooks/useShellShortcuts";
import { LanguageContext } from "../i18n/useCatalog";
import { fakeExecCommand } from "../test/fakeExecCommand";
import type { Language } from "../utils/language";
import type { PickerReference } from "../utils/referencePicker";
import { MarkdownField } from "./MarkdownField";

const references: PickerReference[] = [
  {
    type: "states",
    id: "chancelant",
    name: "Chancelant",
    otherName: "Staggered",
    description: "Perd sa manœuvre.",
  },
  {
    type: "talents",
    id: "parade",
    name: "Parade",
    otherName: "Parry",
    description: "Réduit les dégâts.",
  },
  {
    type: "npcs",
    id: "garde",
    name: "Garde",
    otherName: "",
    description: "Sbire",
  },
];

function Harness({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  // The shell's Escape closes the top Overlay.
  const overlays = useOverlayStack();
  useShellShortcuts(overlays.closeTop);
  return (
    <OverlayStackContext value={overlays}>
      <MarkdownField
        label="Description"
        value={value}
        onChange={setValue}
        lang="fr"
        references={references}
      />
    </OverlayStackContext>
  );
}

const renderField = (initial = "", language: Language = "fr") => {
  const user = userEvent.setup();
  render(
    <LanguageContext value={language}>
      <Harness initial={initial} />
    </LanguageContext>,
  );
  const area = screen.getByRole<HTMLTextAreaElement>("textbox", {
    name: "Description",
  });
  return { user, area };
};

const select = (area: HTMLTextAreaElement, word: string) => {
  const start = area.value.indexOf(word);
  area.setSelectionRange(start, start + word.length);
};

let execCommand: ReturnType<typeof fakeExecCommand>;
beforeEach(() => {
  execCommand = fakeExecCommand();
});

describe("MarkdownField", () => {
  it.each([
    ["Gras", "**", "Il est **fort**."],
    ["Italique", "_", "Il est _fort_."],
  ])("wraps the selection with the %s button", async (name, mark, text) => {
    const { user, area } = renderField("Il est fort.");
    select(area, "fort");
    await user.click(screen.getByRole("button", { name }));
    expect(area).toHaveValue(text);
    expect(area).toHaveFocus();
    expect(area.selectionStart).toBe(7 + mark.length);
    // Only the changed range goes through the browser, so undo is native.
    expect(execCommand).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["{Control>}b{/Control}", "**fort**"],
    ["{Control>}i{/Control}", "_fort_"],
    ["{Meta>}b{/Meta}", "**fort**"],
  ])("wraps the selection on %s", async (keys, text) => {
    const { user, area } = renderField("fort");
    area.focus();
    select(area, "fort");
    await user.keyboard(keys);
    expect(area).toHaveValue(text);
  });

  it("unwraps a marked selection", async () => {
    const { user, area } = renderField("un **mot** ici");
    select(area, "mot");
    await user.click(screen.getByRole("button", { name: "Gras" }));
    expect(area).toHaveValue("un mot ici");
  });

  it("counts the References not found as the text changes", async () => {
    const { user, area } = renderField("[[states:chancelant]]");
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("");
    await user.click(area);
    await user.paste(" [[states:x]]");
    expect(status).toHaveTextContent("1 référence introuvable");
    await user.paste(" [[talents:y]]");
    expect(status).toHaveTextContent("2 références introuvables");
    await user.clear(area);
    expect(status).toHaveTextContent("");
  });

  it("speaks the interface Language", async () => {
    const { user, area } = renderField("[[states:x]]", "en");
    expect(screen.getByRole("toolbar", { name: "Formatting" })).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent(
      "1 reference not found",
    );
    await user.click(screen.getByRole("button", { name: "Italic" }));
    expect(area.value).toContain("_italic text_");
  });

  const picker = () => screen.getByRole("dialog");

  it("inserts a Reference from the link button over the selected words", async () => {
    const { user, area } = renderField("Il est sonné.");
    select(area, "sonné");
    await user.click(
      screen.getByRole("button", { name: "Lien vers une règle" }),
    );
    expect(picker()).toHaveTextContent("Le lien portera le texte « sonné ».");
    await user.click(
      within(picker()).getByRole("option", { name: /Chancelant/ }),
    );
    expect(area).toHaveValue("Il est [[states:chancelant|sonné]].");
    expect(area).toHaveFocus();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it.each([
    ["[[[[", "Voir [[talents:parade|Parade]]"],
    ["@", "Voir [[talents:parade|Parade]]"],
  ])("opens on %s and inserts with the keyboard", async (keys, text) => {
    const { user, area } = renderField("Voir ");
    await user.type(area, keys);
    expect(screen.getByRole("combobox")).toHaveFocus();
    await user.keyboard("par{Enter}");
    expect(area).toHaveValue(text);
    expect(area).toHaveFocus();
  });

  it("moves the highlight with the arrows", async () => {
    const { user, area } = renderField();
    await user.type(area, "@");
    // NPCs first, then by name; an NPC reads as its target.
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowUp}{ArrowUp}{Enter}");
    expect(area).toHaveValue("[[npcs:garde]]");
  });

  it("opens on Ctrl+K and closes on Escape, leaving the text", async () => {
    const { user, area } = renderField("texte");
    area.focus();
    await user.keyboard("{Control>}k{/Control}");
    expect(screen.getByRole("combobox")).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(area).toHaveFocus();
    expect(area).toHaveValue("texte");
  });

  it("does not open on an e-mail address or a single bracket", async () => {
    const { user, area } = renderField();
    await user.type(area, "a@b [[");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows names in both Languages, filtered by type", async () => {
    const { user } = renderField("", "en");
    await user.click(screen.getByRole("button", { name: "Link to a rule" }));
    await user.click(
      within(picker()).getByRole("radio", { name: "Conditions" }),
    );
    const options = within(picker()).getAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent("Chancelant Staggered");
    expect(options[0]).toHaveTextContent("Condition");
    await user.type(screen.getByRole("combobox"), "zzz");
    expect(picker()).toHaveTextContent("No rule matches.");
  });
});
