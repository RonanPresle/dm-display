import { z } from "zod";
import { ALL_WORLDS, PAGES, type Page } from "./pages";
import { readPref, writePref, type PrefStorage } from "./prefStorage";

/** Kept apart from the combat state so its migrations never touch them. */
export const PAGE_STORAGE_KEY = "dm-display:page:v1";
export const WORLD_STORAGE_KEY = "dm-display:world:v1";

const DEFAULT_PAGE: Page = "scenario";

const storedPageSchema = z.enum(PAGES).catch(DEFAULT_PAGE);

/**
 * A stored World is kept even if it isn't loaded yet: the App falls back to
 * all Worlds while it's missing, without forgetting it.
 */
const storedWorldSchema = z.string().regex(/\S/).catch(ALL_WORLDS);

export const parseStoredPage = (raw: string | null): Page =>
  storedPageSchema.parse(raw);

export const parseStoredWorld = (raw: string | null): string =>
  storedWorldSchema.parse(raw);

type Reader = Pick<PrefStorage, "getItem">;
type Writer = Pick<PrefStorage, "setItem">;

export const loadPage = (storage?: Reader) =>
  parseStoredPage(readPref(PAGE_STORAGE_KEY, storage));

export const loadWorld = (storage?: Reader) =>
  parseStoredWorld(readPref(WORLD_STORAGE_KEY, storage));

export const savePage = (page: Page, storage?: Writer) =>
  writePref(PAGE_STORAGE_KEY, page, storage);

export const saveWorld = (world: string, storage?: Writer) =>
  writePref(WORLD_STORAGE_KEY, world, storage);

/** Whether the Scenario's References column is shown (wide screens only). */
export const REFERENCES_STORAGE_KEY = "dm-display:references:v1";

const REFERENCES_VALUE: Record<string, boolean | undefined> = {
  shown: true,
  hidden: false,
};

export const parseStoredReferences = (raw: string | null): boolean | null =>
  (raw === null ? undefined : REFERENCES_VALUE[raw]) ?? null;

export const loadReferences = (storage?: Reader) =>
  parseStoredReferences(readPref(REFERENCES_STORAGE_KEY, storage));

export const saveReferences = (shown: boolean, storage?: Writer) =>
  writePref(REFERENCES_STORAGE_KEY, shown ? "shown" : "hidden", storage);
