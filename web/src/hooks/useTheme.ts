import { useCallback, useEffect, useState } from "react";
import {
  DARK_QUERY,
  effectiveTheme,
  loadTheme,
  otherTheme,
  saveTheme,
  type Theme,
} from "../utils/theme";

type DarkQuery = {
  matches: boolean;
  addEventListener: (
    type: "change",
    fn: (e: { matches: boolean }) => void,
  ) => void;
  removeEventListener: (
    type: "change",
    fn: (e: { matches: boolean }) => void,
  ) => void;
};

/** The system's dark-mode media query; the one place `matchMedia` is read. */
export const browserDarkQuery = (): DarkQuery => window.matchMedia(DARK_QUERY);

/**
 * The GM screen's theme, applied to `<html data-theme>`. While disabled it is
 * dark, storage and the system are never read, and `toggle` is null.
 */
export function useTheme(enabled: boolean, darkQuery = browserDarkQuery) {
  const [stored, setStored] = useState<Theme | null>(() =>
    enabled ? loadTheme() : null,
  );
  const [systemDark, setSystemDark] = useState(
    () => enabled && darkQuery().matches,
  );
  const theme = effectiveTheme({ enabled, stored, systemDark });

  useEffect(() => {
    if (!enabled) return;
    const media = darkQuery();
    const onChange = (e: { matches: boolean }) => setSystemDark(e.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [enabled, darkQuery]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggle = useCallback(() => {
    const next = otherTheme(theme);
    setStored(next);
    saveTheme(next);
  }, [theme]);

  return { theme, toggle: enabled ? toggle : null };
}
