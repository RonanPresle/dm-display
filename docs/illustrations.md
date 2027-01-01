# Illustrations (`illustrations.json`)

An **Illustration** is an image the GM shows or reads at the table (map, place, NPC, lore, handout), listed in a catalog. Common and every World can hold one `illustrations.json`, next to its `images/` folder (ADR 0004). Common's is `<DATA_DIR>/common/illustrations.json`; a World's is `<DATA_DIR>/worlds/<world>/illustrations.json`.

- A scope with no catalog has no Illustrations and no warning.
- An unreadable catalog (invalid JSON, a folder, a top-level array) gets one warning and the scope has none.
- Only a regular file is read.

## JSON schema

The file is an object with an optional `$schema` and an `entries` array, described by the generated `schemas/illustrations.schema.json` (see the [README](../README.md#json-schemas-of-data-files)); the app ignores `$schema`.

| Field      | Required | Rules                                                                                |
| ---------- | -------- | ------------------------------------------------------------------------------------ |
| `id`       | Yes      | Lowercase slug (`^[a-z0-9][a-z0-9_-]*$`), unique across Common and every World       |
| `file`     | Yes      | Path under the scope's `images/` folder; `.png .jpg .jpeg .webp .gif .avif`; no `..` |
| `title`    | Yes      | Free text: a French string, or `{ "fr": ..., "en": ... }` with at least one          |
| `category` | Yes      | `map`, `place`, `npc`, `lore` or `handout`                                           |

```json
{
  "$schema": "../../dm-display/schemas/illustrations.schema.json",
  "entries": [
    {
      "id": "tavern-map",
      "file": "maps/tavern.png",
      "title": { "fr": "La taverne", "en": "The tavern" },
      "category": "map"
    }
  ]
}
```

## Warnings

Warnings carry a code and params (ADR 0003); `path` is the catalog.

- An entry with a missing or invalid field, an unknown category or a bad id is dropped, with a warning on its field (`entries.<i>.<field>`).
- A `file` with `..`, an absolute path or a disallowed extension is dropped with `unsafeIllustrationFile`; so is a file that is a link leaving `images/`.
- A `file` missing from the scope's `images/` folder is dropped from the list with `illustrationFileMissing`; `GET /api/illustrations/{id}` still gives the entry, with that warning.
- An id used by two entries, in the same catalog or in two scopes, keeps both entries and warns on each with `duplicateIllustrationId`. Both are flagged unresolvable: a Scenario reference cannot name either until one id is renamed.
- Titles without English appear in `pnpm validate:translations` and the Translations drawer.

## API

`GET /api/illustrations` returns `{ illustrations: [{ id, world, url, title, category }], warnings }`: every valid Illustration, flat across scopes, Common first (`world: null`), then each World alphabetically, in catalog order. `url` is built by the server (`/api/common/images/<path>` or `/api/worlds/<world>/images/<path>`, each segment URL-encoded); the file path itself is not sent. A duplicate id stays in the list. `warnings` are the catalog warnings above, as `{ path, code, params }`.

`GET`, `PUT` and `DELETE /api/illustrations/{id}` and `POST /api/illustrations` read and write one entry, as `{ id, file, title, category, world }`; `openapi.json` has their statuses and bodies. `world` picks the catalog (`null` is Common) and is not stored.

- `POST` derives the id from the title and never reuses one that any catalog holds or has deleted.
- A `PUT` with another `world` moves the entry: it is added to that catalog, then removed from the first one. If that catalog already has the id, nothing changes (`409 idTaken`). The image file is not moved; the client uploads a copy first.
- `DELETE` moves the catalog entry to the same path under `.trash/`. The image file stays.
- A `file` that does not exist is saved, with a warning.

Of two entries with one id, `GET`, `PUT` and `DELETE` take `?currentWorld=<world>` (empty for Common) to name the one in that scope. Without it they name the first: Common's, then the Worlds' alphabetically. In a `PUT`, the query says where the entry is now and the body's `world` where it goes.

Both image routes serve only the allowed image extensions, reject `..`, hidden or backslash segments with 400 and symlinks leaving `images/` with 403.

## Editing on the GM screen

The Illustrations Page adds, edits and deletes entries. A chosen image is uploaded on Save, into the scope's `images/illustrations/` (an NPC portrait goes to the World's `images/pnj/`), under the slug of its file name, with `-2`, `-3`… on a clash; it takes PNG, JPEG, WebP, GIF or AVIF up to 20 MB. A move to another scope uploads a copy there.

The screen never deletes or overwrites an image file: replacing an image, moving or deleting an entry leaves the old file on disk. A save rewrites `illustrations.json` as canonical JSON (2-space indent, trailing newline), at any time; a deleted entry goes to the same path under `.trash/`, and its id is not reused.

## The Illustrations Page

The Page shows the selected World's Illustrations, then Common's. Under "Tous les mondes" it shows the Worlds alphabetically, then Common, each in catalog order, and tags each card with its World or "Commun" / "Common" (the tag is absent under a single World). The category control (Tout, Cartes, Lieux, PNJ, Univers, Aides de jeu) filters the grid and the count. Cards are 3:2 frames, cover-cropped from the centre and lazy-loaded; they show the title and category, never the file name or path. A file that fails to load shows a placeholder with the title.

The button in a card's corner opens the zoom: the image with its title over a blurred backdrop. `Escape` or a click closes it; there are no arrows, counter or hint. A broken file shows the placeholder with the title there too. **Actualiser** refetches `/api/illustrations`.

## Checking a catalog

`pnpm validate:illustrations` prints one line per warning (`<catalog>: <code> (<params>)`) and a total; it exits 1 when there is a warning. `--json` prints `{ valid, illustrations: [{ id, world, unresolvable }], warnings, translations }`, `translations` being the title coverage report of `validate:translations --json`.
