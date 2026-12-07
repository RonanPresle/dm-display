/**
 * Off until the Combat (#186) and NPC (#187) redesigns land: dark is forced,
 * storage is ignored, the button is hidden and `T` does nothing. Turning the
 * light theme on is this one line.
 */
export const THEME_TOGGLE_ENABLED = false;

/** Kept apart from the combat state so its migrations never touch it. */
export const THEME_STORAGE_KEY = "dm-display:theme:v1";

export const DARK_QUERY = "(prefers-color-scheme: dark)";

export type Theme = "light" | "dark";

/** The GM's stored choice; anything else means "follow the system". */
export function parseStoredTheme(raw: string | null): Theme | null {
  return raw === "light" || raw === "dark" ? raw : null;
}

type ThemeInput = {
  enabled: boolean;
  stored: Theme | null;
  systemDark: boolean;
};

/** Before the GM's first toggle the system decides; after it, their choice. */
export function effectiveTheme({
  enabled,
  stored,
  systemDark,
}: ThemeInput): Theme {
  if (!enabled) return "dark";
  return stored ?? (systemDark ? "dark" : "light");
}

export const otherTheme = (theme: Theme): Theme =>
  theme === "dark" ? "light" : "dark";

export function loadTheme(storage?: Pick<Storage, "getItem">) {
  try {
    return parseStoredTheme(
      (storage ?? localStorage).getItem(THEME_STORAGE_KEY),
    );
  } catch {
    return null;
  }
}

export function saveTheme(theme: Theme, storage?: Pick<Storage, "setItem">) {
  try {
    (storage ?? localStorage).setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota or security errors
  }
}

/**
 * The inline script the HTML entry runs before paint. It repeats
 * `effectiveTheme` in plain ES5, and its tests run the same cases.
 */
export function themeBootScript(enabled: boolean) {
  if (!enabled) return `document.documentElement.dataset.theme="dark";`;
  return [
    `var t=null;`,
    `try{t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})}catch(e){}`,
    `if(t!=="light"&&t!=="dark")t=matchMedia(${JSON.stringify(DARK_QUERY)}).matches?"dark":"light";`,
    `document.documentElement.dataset.theme=t;`,
  ].join("");
}
