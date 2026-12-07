/** The slice of `Storage` a stored preference needs; tests inject a fake. */
export type PrefStorage = Pick<Storage, "getItem" | "setItem">;

/** The raw stored value, or null when it's missing or storage is blocked. */
export function readPref(key: string, storage?: Pick<PrefStorage, "getItem">) {
  try {
    return (storage ?? localStorage).getItem(key);
  } catch {
    return null;
  }
}

export function writePref(
  key: string,
  value: string,
  storage?: Pick<PrefStorage, "setItem">,
) {
  try {
    (storage ?? localStorage).setItem(key, value);
  } catch {
    // Ignore storage quota or security errors
  }
}
