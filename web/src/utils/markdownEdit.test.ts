import { describe, expect, it } from "vitest";
import {
  continueList,
  detectTrigger,
  type Edit,
  insertBlock,
  insertReference,
  type LinePrefix,
  type PickedReference,
  toggleLinePrefix,
  toggleWrap,
} from "./markdownEdit";

/** `^` marks the caret, or both ends of the selection. */
const edit = (marked: string): Edit => {
  const [head = "", middle, tail] = marked.split("^");
  return tail === undefined
    ? {
        text: head + (middle ?? ""),
        selection: { start: head.length, end: head.length },
      }
    : {
        text: head + middle + tail,
        selection: {
          start: head.length,
          end: head.length + (middle?.length ?? 0),
        },
      };
};

const show = ({ text, selection: { start, end } }: Edit) =>
  start === end
    ? `${text.slice(0, start)}^${text.slice(start)}`
    : `${text.slice(0, start)}^${text.slice(start, end)}^${text.slice(end)}`;

/** Runs a helper on a marked text and fails if it touched its input. */
const run = (marked: string, helper: (input: Edit) => Edit) => {
  const input = edit(marked);
  const copy = structuredClone(input);
  const output = helper(input);
  expect(input).toEqual(copy);
  return show(output);
};

const bold = (marked: string) =>
  run(marked, (input) => toggleWrap(input, "**", "texte en gras"));
const italic = (marked: string) =>
  run(marked, (input) => toggleWrap(input, "_", "texte en italique"));

describe("toggleWrap", () => {
  it("wraps the selection and keeps it selected", () => {
    expect(bold("a ^big^ wolf")).toBe("a **^big^** wolf");
    expect(italic("a ^big^ wolf")).toBe("a _^big^_ wolf");
  });

  it("leaves surrounding spaces of the selection outside the marks", () => {
    expect(bold("a ^big ^wolf")).toBe("a **^big^** wolf");
  });

  it("inserts a selected placeholder without a selection", () => {
    expect(bold("a ^ wolf")).toBe("a **^texte en gras^** wolf");
  });

  it("unwraps a selection, with its marks inside or outside", () => {
    expect(bold("a **^big^** wolf")).toBe("a ^big^ wolf");
    expect(bold("a ^**big**^ wolf")).toBe("a ^big^ wolf");
    expect(italic("a _^big^_ wolf")).toBe("a ^big^ wolf");
  });

  it("unwraps around a caret inside the marks", () => {
    expect(bold("a **bi^g** wolf")).toBe("a bi^g wolf");
    expect(italic("a *bi^g* wolf")).toBe("a bi^g wolf");
  });

  it("tells bold from italic", () => {
    expect(italic("**^big^**")).toBe("**_^big^_**");
    expect(italic("**_^big^_**")).toBe("**^big^**");
    expect(bold("**_^big^_**")).toBe("_^big^_");
  });

  it("does not take underscores inside a word for italic", () => {
    expect(italic("snake_ca^se_name")).toBe(
      "snake_ca_^texte en italique^_se_name",
    );
  });
});

describe("toggleLinePrefix", () => {
  const prefix = (marked: string, kind: LinePrefix | null) =>
    run(marked, (input) => toggleLinePrefix(input, kind));

  it("sets and removes a prefix, keeping the caret in the text", () => {
    expect(prefix("Ga^te", "## ")).toBe("## Ga^te");
    expect(prefix("## Ga^te", "## ")).toBe("Ga^te");
    expect(prefix("^", "- ")).toBe("- ^");
  });

  it("replaces another prefix", () => {
    expect(prefix("- Ga^te", "### ")).toBe("### Ga^te");
    expect(prefix("#^## Gate", "> ")).toBe("> ^Gate");
  });

  it("strips any prefix for plain text", () => {
    expect(prefix("> Ga^te", null)).toBe("Ga^te");
    expect(prefix("- [ ] Ga^te", null)).toBe("Ga^te");
  });

  it("prefixes every selected line, skipping blank ones", () => {
    expect(prefix("a\no^ne\n\ntw^o\nb", "- ")).toBe("a\n^- one\n\n- two^\nb");
  });

  it("removes the prefix only when every line has it", () => {
    expect(prefix("^> one\n> two^", "> ")).toBe("^one\ntwo^");
    expect(prefix("^- one\ntwo^", "- ")).toBe("^- one\n- two^");
  });

  it("leaves out a line the selection only reaches the start of", () => {
    expect(prefix("^one\n^two", "- ")).toBe("- ^one^\ntwo");
  });
});

describe("continueList", () => {
  const enter = (marked: string) => {
    const output = continueList(edit(marked));
    return output === null ? null : show(output);
  };

  it("starts the next item with the same indent and marker", () => {
    expect(enter("- one^")).toBe("- one\n- ^");
    expect(enter("  * one^ two")).toBe("  * one\n  * ^ two");
  });

  it("starts the next task unchecked", () => {
    expect(enter("- [x] done^")).toBe("- [x] done\n- [ ] ^");
  });

  it("ends the list on an empty item", () => {
    expect(enter("- one\n- ^")).toBe("- one\n^");
    expect(enter("- one\n  - [ ] ^\nafter")).toBe("- one\n^\nafter");
  });

  it("leaves Enter to the textarea elsewhere", () => {
    expect(enter("plain^")).toBeNull();
    expect(enter("^- one")).toBeNull();
    expect(enter("- ^one^")).toBeNull();
    expect(enter("**bold**^")).toBeNull();
  });
});

describe("insertBlock", () => {
  const table = "| A | B |\n| --- | --- |\n|  |  |";
  const act = "### Act I\n\n- **Trigger**: ";
  const block = (marked: string, source: string) =>
    run(marked, (input) => insertBlock(input, source));

  it("replaces an empty line, with the caret in the first cell", () => {
    expect(block("^", table)).toBe("| A | B |\n| --- | --- |\n| ^ |  |");
    expect(block("a\n\n^\n\nb", act)).toBe(
      "a\n\n### Act I\n\n- **Trigger**: ^\n\nb",
    );
  });

  it("goes after a line with text, a blank line on both sides", () => {
    expect(block("on^e\ntwo", "---")).toBe("one\n\n---^\n\ntwo");
  });

  it("adds the blank line missing around an empty line", () => {
    expect(block("one\n^\ntwo", "---")).toBe("one\n\n---^\n\ntwo");
  });
});

describe("detectTrigger", () => {
  const trigger = (marked: string) => detectTrigger(edit(marked));

  it("finds [[, @ and / at the start of a line, with the query", () => {
    expect(trigger("a\n[[City Gu^")).toEqual({
      kind: "reference",
      start: 2,
      end: 11,
      query: "City Gu",
    });
    expect(trigger("@gua^")).toMatchObject({
      kind: "reference",
      start: 0,
      query: "gua",
    });
    expect(trigger("a\n/tab^")).toEqual({
      kind: "slash",
      start: 2,
      end: 6,
      query: "tab",
    });
  });

  it("finds [[ and @, but not /, after a space", () => {
    expect(trigger("See [[^")).toMatchObject({ start: 4, query: "" });
    expect(trigger("See @^")).toMatchObject({ start: 4, query: "" });
    expect(trigger("See /^")).toBeNull();
  });

  it("ignores @ and / in the middle of a word", () => {
    expect(trigger("gm@table^")).toBeNull();
    expect(trigger("and/or^")).toBeNull();
  });

  it("stops at the end of the query", () => {
    expect(trigger("[[states:prone]] then^")).toBeNull();
    expect(trigger("@gm later^")).toBeNull();
    expect(trigger("/ table^")).toBeNull();
    expect(trigger("[[a\nb^")).toBeNull();
    expect(trigger("@^gm^")).toBeNull();
  });
});

describe("insertReference", () => {
  const prone: PickedReference = { type: "states", id: "prone", name: "Prone" };
  const guard: PickedReference = { type: "npcs", id: "guard" };
  const insert = (marked: string, picked: PickedReference) =>
    run(marked, (input) => insertReference(input, picked));

  it("writes the name, lowercasing a state inside a sentence", () => {
    expect(insert("^", prone)).toBe("[[states:prone|Prone]]^");
    expect(insert("Done. ^", prone)).toBe("Done. [[states:prone|Prone]]^");
    expect(insert("He is^", prone)).toBe("He is [[states:prone|prone]]^");
    expect(insert("(^", prone)).toBe("([[states:prone|prone]]^");
  });

  it("writes no label for a reference picked without a name", () => {
    expect(insert("See ^", guard)).toBe("See [[npcs:guard]]^");
  });

  it("labels the reference with the selection", () => {
    expect(insert("See ^the man ^now", guard)).toBe(
      "See [[npcs:guard|the man]]^ now",
    );
    expect(insert("^a [b] | c^", guard)).toBe("[[npcs:guard|a b c]]^");
  });

  it("replaces the typed trigger and query, not labelling with them", () => {
    const input = edit("See @gua^ now");
    const found = detectTrigger(input) ?? undefined;
    expect(show(insertReference(input, guard, found))).toBe(
      "See [[npcs:guard]]^ now",
    );
  });

  it("escapes the label's pipe in a table row", () => {
    expect(insert("| a | ^ |", prone)).toBe(
      "| a | [[states:prone\\|prone]]^ |",
    );
    expect(insert("a | b\n--|--\nc | ^", prone)).toBe(
      "a | b\n--|--\nc | [[states:prone\\|prone]]^",
    );
    expect(insert("> | a |\n> | ^ |", prone)).toContain("prone\\|");
  });

  it("does not escape it outside a table", () => {
    expect(insert("| a |\n\nb ^", prone)).not.toContain("\\");
    expect(insert("a | b ^", prone)).not.toContain("\\");
    expect(insert("text\n---\n^", prone)).not.toContain("\\");
  });
});
