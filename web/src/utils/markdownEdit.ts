/**
 * Pure editing of a Markdown source held by a textarea: each helper takes the
 * text and its selection and returns new ones.
 */
export type Selection = { readonly start: number; readonly end: number };
export type Edit = { readonly text: string; readonly selection: Selection };

const replace = (
  text: string,
  { start, end }: Selection,
  insert: string,
): string => text.slice(0, start) + insert + text.slice(end);

/** The selection without the spaces at its ends. */
function trimmed({ text, selection }: Edit): Selection {
  const selected = text.slice(selection.start, selection.end);
  if (selected.trim() === "") return selection;
  return {
    start: selection.start + selected.length - selected.trimStart().length,
    end: selection.end - (selected.length - selected.trimEnd().length),
  };
}

const lineAt = (text: string, position: number): Selection => {
  const start = text.slice(0, position).lastIndexOf("\n") + 1;
  const next = text.indexOf("\n", position);
  return { start, end: next < 0 ? text.length : next };
};

export type WrapMark = "**" | "_";

/** Spans a mark already covers on a line; group 1 is the marked text. */
const WRAPPED: Record<WrapMark, readonly RegExp[]> = {
  "**": [/\*\*(?=\S)(.+?)(?<=\S)\*\*/dg],
  _: [
    /(?<![\p{L}\p{N}_])_(?=[^\s_])(.+?)(?<=[^\s_])_(?![\p{L}\p{N}_])/dgu,
    /(?<![*\\])\*(?=[^\s*])(.+?)(?<=[^\s*])\*(?!\*)/dg,
  ],
};

type Span = { outer: Selection; inner: Selection };

function wrappedSpan(input: Edit, mark: WrapMark): Span | undefined {
  const { start, end } = trimmed(input);
  const line = lineAt(input.text, start);
  const source = input.text.slice(line.start, line.end);
  const caret = start === end;
  for (const pattern of WRAPPED[mark]) {
    for (const match of source.matchAll(pattern)) {
      const inner = match.indices?.[1];
      if (inner === undefined) continue;
      const outer = {
        start: line.start + match.index,
        end: line.start + match.index + match[0].length,
      };
      const inside = caret
        ? outer.start < start && end < outer.end
        : outer.start <= start && end <= outer.end;
      if (inside) {
        return {
          outer,
          inner: { start: line.start + inner[0], end: line.start + inner[1] },
        };
      }
    }
  }
  return undefined;
}

function unwrap(input: Edit, { outer, inner }: Span): Edit {
  const content = input.text.slice(inner.start, inner.end);
  const move = (position: number) =>
    outer.start + Math.min(Math.max(position - inner.start, 0), content.length);
  return {
    text: replace(input.text, outer, content),
    selection: {
      start: move(input.selection.start),
      end: move(input.selection.end),
    },
  };
}

/** Bold or italic on and off; `placeholder` fills an empty selection. */
export function toggleWrap(
  input: Edit,
  mark: WrapMark,
  placeholder: string,
): Edit {
  const span = wrappedSpan(input, mark);
  if (span !== undefined) return unwrap(input, span);
  const range = trimmed(input);
  const content = input.text.slice(range.start, range.end) || placeholder;
  const start = range.start + mark.length;
  return {
    text: replace(input.text, range, mark + content + mark),
    selection: { start, end: start + content.length },
  };
}

export type LinePrefix = "# " | "## " | "### " | "- " | "> ";

const ANY_PREFIX = /^(#{1,3} |\s*[-*] (\[[ x]\] )?|> ?)/;

const HAS_PREFIX: Record<LinePrefix, RegExp> = {
  "# ": /^# /,
  "## ": /^## /,
  "### ": /^### /,
  "- ": /^\s*[-*] /,
  "> ": /^> ?/,
};

function prefixLines(lines: string[], prefix: LinePrefix | null): string[] {
  const skipBlank = lines.length > 1;
  const has = prefix === null ? null : HAS_PREFIX[prefix];
  const remove =
    has !== null &&
    lines.some((line) => line.trim()) &&
    lines.every((line) => !line.trim() || has.test(line));
  return lines.map((line) => {
    if (skipBlank && !line.trim()) return line;
    if (has !== null && remove) return line.replace(has, "");
    if (has?.test(line)) return line;
    return (prefix ?? "") + line.replace(ANY_PREFIX, "");
  });
}

/**
 * Turns the selected lines into headings, list items or quotes, and back to
 * text when they all are already. `null` strips any prefix.
 */
export function toggleLinePrefix(input: Edit, prefix: LinePrefix | null): Edit {
  const { text } = input;
  const { start, end } = input.selection;
  const last = end > start && text[end - 1] === "\n" ? end - 1 : end;
  const range = {
    start: lineAt(text, start).start,
    end: lineAt(text, last).end,
  };
  const source = text.slice(range.start, range.end);
  const lines = source.split("\n");
  const block = prefixLines(lines, prefix).join("\n");
  const blockEnd = range.start + block.length;
  const output = replace(text, range, block);
  if (lines.length > 1) {
    return { text: output, selection: { start: range.start, end: blockEnd } };
  }
  // One line: the caret stays on the same character.
  const delta = block.length - source.length;
  const contentStart =
    range.start + block.length - block.replace(ANY_PREFIX, "").length;
  const move = (position: number) => Math.max(contentStart, position + delta);
  return {
    text: output,
    selection: { start: move(start), end: move(last) },
  };
}

const LIST_ITEM = /^(\s*)([-*]) (\[[ x]\] )?(.*)$/;

/** Enter in a list; `null` when the textarea's own Enter is right. */
export function continueList(input: Edit): Edit | null {
  const { text, selection } = input;
  if (selection.start !== selection.end) return null;
  const caret = selection.start;
  const line = lineAt(text, caret);
  const match = LIST_ITEM.exec(text.slice(line.start, line.end));
  if (match === null) return null;
  const [, indent = "", marker = "", task, content = ""] = match;
  if (content.trim() === "" && caret === line.end) {
    return {
      text: replace(text, line, ""),
      selection: { start: line.start, end: line.start },
    };
  }
  if (caret < line.end - content.length) return null;
  const item = `\n${indent}${marker} ${task === undefined ? "" : "[ ] "}`;
  const position = caret + item.length;
  return {
    text: replace(text, selection, item),
    selection: { start: position, end: position },
  };
}

/** The empty first cell or field of an inserted block, where typing starts. */
const FIRST_FIELD = /: (?=\n|$)|\| (?= \|)/;

/**
 * Puts a block on lines of its own: in place of an empty line, else after the
 * caret's line.
 */
export function insertBlock(input: Edit, block: string): Edit {
  const { text } = input;
  const line = lineAt(text, input.selection.start);
  const current = text.slice(line.start, line.end);
  const head = text.slice(0, line.start) + (current.trim() ? current : "");
  const tail = text.slice(line.end);
  const before = head === "" ? "" : head.replace(/\n*$/, "\n\n");
  const after = tail === "" ? "" : tail.replace(/^\n*/, "\n\n");
  const field = FIRST_FIELD.exec(block);
  const caret =
    before.length +
    (field === null ? block.length : field.index + field[0].length);
  return {
    text: before + block + after,
    selection: { start: caret, end: caret },
  };
}
