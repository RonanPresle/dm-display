import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import {
  OverlayStackContext,
  useOverlay,
  useOverlayStack,
} from "../hooks/useOverlay";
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

type Profile = "inline" | "document";

/** Stands for the editor Overlay around the field. */
function Editor({ onClose }: { onClose: () => void }) {
  useOverlay(true, onClose);
  return <p>{"editor open"}</p>;
}

type HarnessProps = { initial: string; profile: Profile; lang: Language };

function Harness({ initial, profile, lang }: HarnessProps) {
  const [value, setValue] = useState(initial);
  // The shell's Escape closes the top Overlay.
  const overlays = useOverlayStack();
  useShellShortcuts(overlays.closeTop);
  const [editing, setEditing] = useState(true);
  return (
    <OverlayStackContext value={overlays}>
      {editing && <Editor onClose={() => setEditing(false)} />}
      <MarkdownField
        label="Description"
        value={value}
        onChange={setValue}
        lang={lang}
        references={references}
        profile={profile}
      />
    </OverlayStackContext>
  );
}

const renderField = (
  initial = "",
  language: Language = "fr",
  profile: Profile = "inline",
  lang: Language = "fr",
) => {
  const user = userEvent.setup();
  render(
    <LanguageContext value={language}>
      <Harness initial={initial} profile={profile} lang={lang} />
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
    expect(area.value).toContain("_texte en italique_");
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

describe("MarkdownField, text in another Language than the screen", () => {
  const renderEnglish = () => renderField("", "fr", "document", "en");

  it("writes its placeholders and table in the text's Language", async () => {
    const { user, area } = renderEnglish();
    await user.click(screen.getByRole("button", { name: "Gras" }));
    expect(area).toHaveValue("**bold text**");
    await user.clear(area);
    await user.click(
      screen.getByRole("button", { name: "Insérer un tableau" }),
    );
    expect(area.value).toContain("| Column 1 |");
  });

  it("writes an act in the text's Language, from the screen's menu", async () => {
    const { user, area } = renderEnglish();
    await user.type(area, "/");
    await user.click(screen.getByRole("option", { name: /Acte/ }));
    expect(area.value).toContain("### Act I — Title");
  });
});

describe("MarkdownField, document profile", () => {
  const renderDocument = (initial = "") =>
    renderField(initial, "fr", "document");
  const button = (name: string | RegExp) =>
    screen.getByRole("button", { name });
  const lineType = () =>
    screen.getByRole("combobox", { name: "Type de ligne" });

  it("keeps the blocks off the inline profile", async () => {
    const { user, area } = renderField("- un");
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Liste à puces" })).toBeNull();
    await user.type(area, "{Enter}");
    expect(area).toHaveValue("- un\n");
  });

  it.each([
    ["Titre", "# Porte"],
    ["Section", "## Porte"],
    ["Sous-section", "### Porte"],
    ["Puce", "- Porte"],
    ["Citation à lire", "> Porte"],
    ["Texte", "Porte"],
  ])("turns the line into %s", async (option, text) => {
    const { user, area } = renderDocument(
      option === "Texte" ? "## Porte" : "Porte",
    );
    await user.selectOptions(lineType(), option);
    expect(area).toHaveValue(text);
    expect(area).toHaveFocus();
    expect(lineType()).toHaveDisplayValue(option);
  });

  it("shows the kind of the caret's line", async () => {
    const { user, area } = renderDocument("## Porte\n- clé");
    await user.click(area);
    expect(lineType()).toHaveDisplayValue("Puce");
    await user.keyboard("{Home}{ArrowLeft}");
    expect(lineType()).toHaveDisplayValue("Section");
  });

  it.each([
    ["Liste à puces", "- Porte"],
    ["Citation à lire aux joueurs", "> Porte"],
  ])("toggles the line with %s", async (name, text) => {
    const { user, area } = renderDocument("Porte");
    await user.click(button(name));
    expect(area).toHaveValue(text);
    await user.click(button(name));
    expect(area).toHaveValue("Porte");
  });

  it("inserts a table, where a labelled Reference writes \\|", async () => {
    const { user, area } = renderDocument();
    await user.click(button("Insérer un tableau"));
    expect(area.value).toContain("| Colonne 1 | Colonne 2 | Colonne 3 |\n");
    await user.click(button("Référence"));
    await user.click(screen.getByRole("option", { name: /Chancelant/ }));
    expect(area.value).toContain("| [[states:chancelant\\|chancelant]] |");
  });

  it("continues a list on Enter, and ends it on the second", async () => {
    const { user, area } = renderDocument("- un");
    await user.type(area, "{Enter}deux");
    expect(area).toHaveValue("- un\n- deux");
    await user.keyboard("{Enter}{Enter}fin");
    expect(area).toHaveValue("- un\n- deux\nfin");
  });

  it("words the picker and the hint for a whole document", async () => {
    const { user } = renderDocument("[[states:x]]");
    expect(
      screen.getByRole("status").parentElement?.parentElement,
    ).toHaveTextContent("1 référence introuvable · / en début de ligne");
    await user.click(button("Référence"));
    expect(
      screen.getByRole("combobox", {
        name: "Chercher un PNJ, une illustration, une règle…",
      }),
    ).toHaveFocus();
    expect(screen.getByRole("dialog", { name: "Référence" })).toBeVisible();
  });
});

describe("MarkdownField, / menu", () => {
  const openMenu = async (initial = "", typed = "/") => {
    const rendered = renderField(initial, "fr", "document");
    await rendered.user.type(rendered.area, typed);
    return rendered;
  };
  const menu = () => screen.queryByRole("listbox", { name: "Blocs" });
  const labels = () =>
    screen
      .getAllByRole("option")
      .filter((o) => menu()?.contains(o))
      .map((o) => o.firstChild?.textContent);

  it("lists the canvas's blocks at the start of a line", async () => {
    await openMenu("a\n");
    expect(labels()).toEqual([
      "Section",
      "Sous-section",
      "Titre",
      "Puce",
      "Citation à lire",
      "Tableau",
      "Acte",
      "Référence",
    ]);
  });

  it("stays closed inside a line, on a pasted slash and inline", async () => {
    const { user, area } = await openMenu("a ", "/");
    expect(menu()).toBeNull();
    await user.clear(area);
    await user.paste("/ta");
    expect(menu()).toBeNull();
  });

  it("is not offered by the inline profile", async () => {
    const { user, area } = renderField();
    await user.type(area, "/");
    expect(menu()).toBeNull();
  });

  it("filters by the typed query, accents aside", async () => {
    const { user } = await openMenu("", "/reference");
    expect(labels()).toEqual(["Référence"]);
    await user.keyboard("{Backspace>9/}tab");
    expect(labels()).toEqual(["Tableau"]);
    await user.keyboard("zz");
    expect(menu()?.parentElement).toHaveTextContent(
      "Aucun bloc ne correspond.",
    );
    await user.keyboard(" ");
    expect(menu()).toBeNull();
  });

  it.each([
    ["sec", "## "],
    ["sous", "### "],
    ["titre", "# "],
    ["puce", "- "],
    ["cit", "> "],
  ])("writes the block of /%s", async (query, text) => {
    const { user, area } = await openMenu("", `/${query}`);
    await user.keyboard("{Enter}");
    expect(area).toHaveValue(text);
    expect(area.selectionStart).toBe(text.length);
    expect(menu()).toBeNull();
  });

  it("inserts a table with Tab, the caret in its first empty cell", async () => {
    const { user, area } = await openMenu("", "/tab");
    await user.keyboard("{Tab}x");
    expect(area.value).toMatch(/^\| Colonne 1 .*\n.*\n\| x \|/);
  });

  it("numbers the act after the last one, when clicked", async () => {
    const { user, area } = await openMenu("### Acte I — Début\n", "/act");
    await user.click(screen.getByRole("option", { name: /Acte/ }));
    expect(area).toHaveValue(
      "### Acte I — Début\n\n### Acte II — Titre\n\n- **Déclencheur** : \n- **Indices / Pistes** : \n- **Transition** : ",
    );
    expect(area).toHaveFocus();
  });

  it("moves the highlight with the arrows, around the ends", async () => {
    const { user, area } = await openMenu();
    await user.keyboard("{ArrowUp}");
    const last = screen.getByRole("option", { name: /^Référence/ });
    expect(last).toHaveAttribute("aria-selected", "true");
    expect(area).toHaveAttribute("aria-activedescendant", last.id);
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(area).toHaveValue("### ");
  });

  it("opens the picker for a Reference, in place of /ref", async () => {
    const { user, area } = await openMenu("", "/ref");
    await user.keyboard("{Enter}");
    expect(area).toHaveValue("");
    expect(screen.getByRole("dialog", { name: "Référence" })).toBeVisible();
    await user.keyboard("par{Enter}");
    expect(area).toHaveValue("[[talents:parade|Parade]]");
  });

  it("closes when the caret leaves the query", async () => {
    const { user } = await openMenu("a\n");
    await user.keyboard("{ArrowLeft}");
    expect(menu()).toBeNull();
  });

  it("closes on Escape before the editor Overlay", async () => {
    const { user, area } = await openMenu();
    await user.keyboard("{Escape}");
    expect(menu()).toBeNull();
    expect(screen.getByText("editor open")).toBeVisible();
    expect(area).toHaveValue("/");
    expect(area).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByText("editor open")).toBeNull();
  });
});
