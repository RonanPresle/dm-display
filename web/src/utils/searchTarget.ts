import type { Page } from "./pages";

/** The drawers that can be open over a Page. */
export type Drawer = "rules" | "names" | "translations" | "warnings";

/** The `data-search` name of the field `/` focuses, or null when none applies. */
export function searchTargetName(
  activePage: Page,
  drawer: Drawer | null,
): string | null {
  if (drawer === "rules") return "rules";
  // A drawer without a search covers the Page: nothing to focus.
  if (drawer !== null) return null;
  return activePage;
}

/** Focuses the search field called `name`; false when it isn't mounted. */
export function focusSearch(root: ParentNode, name: string): boolean {
  const field = root.querySelector<HTMLElement>(
    `[data-search="${CSS.escape(name)}"]`,
  );
  if (!field) return false;
  field.focus();
  return true;
}
