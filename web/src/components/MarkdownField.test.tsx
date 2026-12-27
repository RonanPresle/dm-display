import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it } from "vitest";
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
];

function Harness({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  return (
    <MarkdownField
      label="Description"
      value={value}
      onChange={setValue}
      lang="fr"
      references={references}
    />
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
    await user.type(area, " [[[[states:x]]");
    expect(status).toHaveTextContent("1 référence introuvable");
    await user.type(area, " [[[[talents:y]]");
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
});
