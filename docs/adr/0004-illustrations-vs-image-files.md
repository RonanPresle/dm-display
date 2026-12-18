# An Illustration is a catalogued picture; an image is just a file

Every picture file lives under a scope's `images/` folder, NPC portraits included, but only the ones the game master lists in that scope's `illustrations.json`, with an id, a title and a category, are **Illustrations**: they alone appear on the Illustrations **Page** and can be cited from a **Scenario** with `[[illustrations:<id>]]`. So the catalog, the **Page**, the markup and `GET /api/illustrations` carry the domain name, while the `images/` folders and the file URLs (`/api/worlds/:w/images/<path…>`, `/api/common/images/<path…>`) keep the plain one, because they serve any file, portraits too.

## Considered options

- **One word, "image", everywhere**: simpler, but it blurs a portrait file that is not on the **Page** with a catalogued, titled picture that is, and the glossary term would not match what a file listing shows.
- **Rename the folders too** (`illustrations/`): the folders also hold uncatalogued portraits, so the name would lie about them.
- **Discover pictures from the folders** (no catalog): titles would be filenames, which must never reach the players' view, and categories would depend on folder names.

## Consequences

- A file can be both an NPC's portrait and an **Illustration** in the `npc` category; nothing links the two.
- An uncatalogued file in `images/` is ignored silently; a catalogued file that is missing is a warning.
- A catalog is `{ $schema, entries: [...] }`, the same shape as `skills.json` and the talent files (ADR 0003), because a bare array has nowhere to put `$schema`. Its warnings cross the API as `{ path, code, params }` like every other warning (ADR 0003), with `path` the catalog.
- A duplicate id keeps both **Illustrations** on the **Page** but removes them from **Scenario** references.
