import type { Edit } from "./markdownEdit";

/**
 * Writes `edit` into the textarea as typing would, so native undo covers it:
 * only the changed range is replaced, and the browser fires `input`.
 */
export function applyEdit(field: HTMLTextAreaElement, edit: Edit): void {
  const before = field.value;
  const after = edit.text;
  const shortest = Math.min(before.length, after.length);
  let prefix = 0;
  while (prefix < shortest && before[prefix] === after[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < shortest - prefix &&
    before.at(-1 - suffix) === after.at(-1 - suffix)
  )
    suffix++;

  field.focus();
  const insert = after.slice(prefix, after.length - suffix);
  if (before !== after) {
    field.setSelectionRange(prefix, before.length - suffix);
    field.ownerDocument.execCommand(
      insert === "" ? "delete" : "insertText",
      false,
      insert,
    );
  }
  field.setSelectionRange(edit.selection.start, edit.selection.end);
}

/** The textarea's text and selection, as the Markdown helpers take them. */
export const editOf = (field: HTMLTextAreaElement): Edit => ({
  text: field.value,
  selection: { start: field.selectionStart, end: field.selectionEnd },
});
