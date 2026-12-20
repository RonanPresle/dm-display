/** How long a reached entry stays highlighted. */
export const HIGHLIGHT_MS = 2000;

/** Whether the References column is shown, given what was stored and the width. */
export const referencesOpen = (
  stored: boolean | null,
  wide: boolean,
  narrowOpen: boolean,
) => (wide ? (stored ?? true) : narrowOpen);
