import { createContext, useContext, useEffect, useMemo, useRef } from "react";

export type UnsavedChanges = {
  /** Records an editor with unsaved changes; the returned function drops it. */
  hold: () => () => void;
  /** True while any editor has unsaved changes, on a hidden Page too. */
  any: () => boolean;
};

/** The shell's count of editors with unsaved changes. */
export function useUnsavedChangesRegistry(): UnsavedChanges {
  const held = useRef(0);
  return useMemo(
    () => ({
      hold: () => {
        held.current += 1;
        return () => {
          held.current -= 1;
        };
      },
      any: () => held.current > 0,
    }),
    [],
  );
}

const noRegistry: UnsavedChanges = {
  hold: () => () => {},
  any: () => false,
};

export const UnsavedChangesContext = createContext(noRegistry);

/** Tells the shell an editor has unsaved changes while `dirty`. */
export function useUnsavedChanges(dirty: boolean) {
  const { hold } = useContext(UnsavedChangesContext);
  useEffect(() => (dirty ? hold() : undefined), [dirty, hold]);
}
