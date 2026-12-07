import { useCallback, useEffect, useState } from "react";
import {
  DARK_QUERY,
  effectiveTheme,
  loadTheme,
  otherTheme,
  saveTheme,
  type Theme,
} from "../utils/theme";

const systemIsDark = (enabled: boolean) =>
  enabled && window.matchMedia(DARK_QUERY).matches;

/**
 * The GM screen's theme, applied to `<html data-theme>`. While disabled it is
 * dark, storage and the system are never read, and `toggle` is null.
 */
export function useTheme(enabled: boolean) {
  const [stored, setStored] = useState<Theme | null>(() =>
    enabled ? loadTheme() : null,
  );
  const [systemDark, setSystemDark] = useState(() => systemIsDark(enabled));
  const theme = effectiveTheme({ enabled, stored, systemDark });

  useEffect(() => {
    if (!enabled) return;
    const media = window.matchMedia(DARK_QUERY);
    const onChange = (e: { matches: boolean }) => setSystemDark(e.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [enabled]);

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
