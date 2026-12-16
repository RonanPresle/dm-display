import { createContext } from "react";

/** A talent to open on the Talents Page: its id and name in the screen Language. */
export type TalentFocus = { id: string; name: string };

/**
 * Opens the Talents Page on a talent (the go-to link of a talent popover);
 * null where there is no Page to open.
 */
export const GoToTalentsContext = createContext<
  ((talent: TalentFocus) => void) | null
>(null);
