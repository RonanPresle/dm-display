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

## Writing images from the GM screen

The editors upload an image file on its own, then save the entity that points to it: `POST /api/worlds/{world}/images/{folder}` or `/api/common/images/{folder}` with the raw bytes. Portraits go to `pnj/` and **Illustrations** to `illustrations/`. The server names the file from the original filename, adds `-2`, `-3`… on a clash, and returns its path. It accepts only the types the image routes serve, checked against the file's bytes, up to 20 MB.

Image files are create-only through the API: there is no `PUT` and no `DELETE` on them. Replacing an image uploads a new file and points the entity at it. Removing a portrait clears the NPC's field. Moving an **Illustration** or an NPC to another scope uploads a copy of its file into the new scope. Old files stay in `images/`, uncatalogued and ignored.

- **Why not overwrite or delete**: nothing links a portrait and an **Illustration** that share a file, so the server cannot know whether a file is still in use. Leaving it costs disk space only, which a hand clean-up can reclaim.
- **Why not one multipart request with the entity**: it would mix binary bodies into the JSON entity resources. Two requests only leave an orphan file when the second one fails, because the editors upload on Save, not on drop.
- **No cropping**: views crop with CSS. A stored crop frame or a re-encoded file was left out of this effort.
