import { ALL_WORLDS, PAGES, type Page } from "../components/NavBar";

/** Kept apart from the combat state so its migrations never touch them. */
export const PAGE_STORAGE_KEY = "dm-display:page:v1";
export const WORLD_STORAGE_KEY = "dm-display:world:v1";

const DEFAULT_PAGE: Page = "scenario";

export function parseStoredPage(raw: string | null): Page {
  return PAGES.find((page) => page === raw) ?? DEFAULT_PAGE;
}

/**
 * A stored World is kept even if it isn't loaded yet: the App falls back to
 * all Worlds while it's missing, without forgetting it.
 */
export function parseStoredWorld(raw: string | null): string {
  return raw?.trim() ? raw : ALL_WORLDS;
}

const read = (key: string, storage?: Pick<Storage, "getItem">) => {
  try {
    return (storage ?? localStorage).getItem(key);
  } catch {
    return null;
  }
};

const write = (
  key: string,
  value: string,
  storage?: Pick<Storage, "setItem">,
) => {
  try {
    (storage ?? localStorage).setItem(key, value);
  } catch {
    // Ignore storage quota or security errors
  }
};

export const loadPage = (storage?: Pick<Storage, "getItem">) =>
  parseStoredPage(read(PAGE_STORAGE_KEY, storage));

export const loadWorld = (storage?: Pick<Storage, "getItem">) =>
  parseStoredWorld(read(WORLD_STORAGE_KEY, storage));

export const savePage = (page: Page, storage?: Pick<Storage, "setItem">) =>
  write(PAGE_STORAGE_KEY, page, storage);

export const saveWorld = (world: string, storage?: Pick<Storage, "setItem">) =>
  write(WORLD_STORAGE_KEY, world, storage);
