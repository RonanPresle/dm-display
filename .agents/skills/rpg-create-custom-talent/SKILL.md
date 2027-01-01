---
name: rpg-create-custom-talent
description: Interactively create and validate a homebrew Genesys RPG talent JSON entry in DATA_DIR/common/talents.json, with optional English, rule References and duplicate-ID checks. Use when designing, drafting, or adding a custom talent for dm-display.
---

# RPG Create Custom Talent

Interactively author a custom Genesys talent in the Custom talent catalog, `<DATA_DIR>/common/talents.json`, and validate it with `pnpm validate:talent`. Default all Q&A and RPG content to French unless the user explicitly asks for another language.

## 1. Resolve `DATA_DIR` and inspect existing data

1. Resolve `DATA_DIR` as `.agents/skills/data-writing-rules.md` says. The GM screen writes the same files: follow "Files the GM screen writes too" there. A folder written before the GM screen could edit it is converted first: `pnpm format:data`, with the server stopped.
2. Inspect existing optional data (a missing file or directory is normal and must not block creation):
   - **Official talents (`GET /api/talents`, `isCustom: false`)** and **Custom talents (the `entries` of `<DATA_DIR>/common/talents.json`)**: collect every existing talent `id` (normalized lowercase) to detect collisions. Add those of `<DATA_DIR>/.trash/common/talents.json`: a deleted id stays taken.
   - **Rules**: the Official states and qualities (`GET /api/rules`) and the Custom ones of `<DATA_DIR>/common/rules/states.json` and `qualities.json`: list their ids, the only `states` and `qualities` ids a Reference may cite.

## 2. Interactive Q&A

Ask concise questions (French by default) to fill every field of a talent entry in `schemas/talents.schema.json`, the JSON Schema of the talent catalog, following `.agents/skills/data-writing-rules.md` for free text, game wording and References. What the schema does not say:

- **`id`**: propose the slug of the French name (the slug rule of the data-writing rules). Check it at once against every id collected in step 1 (case-insensitive, Official and Custom): a Custom talent never reuses an existing id, so pick another on a collision.
- **`description`**: GFM Markdown; raw HTML is escaped, so write none. Its References use ids found in step 1 (e.g. `[[states:disoriented]]`, `[[qualities:pierce|Pierce 2]]`).
- **`source`**: the campaign or setting label, omitted when there is none.
- Leave out `isCustom`: the server sets it on every talent of `<DATA_DIR>/common/talents.json`.
- **Offer English**: once the French talent is settled, ask whether to add English. If yes, translate `name` and `description` following the data-writing rules.

## 3. Preview and confirm

1. Show the full JSON entry preview, the target path `<DATA_DIR>/common/talents.json`, and whether the file will be created or appended to. Ask for explicit confirmation before writing.
2. Check filesystem safety without following symlinks (`lstat`):
   - **Never delete existing files** and **never silently overwrite** an existing talent entry.
   - Ensure `<DATA_DIR>` and `<DATA_DIR>/common` exist as regular directories (create if missing; stop and warn if either is a file or symlink).
   - If `talents.json` exists: stop and warn if it is a directory, symlink, invalid JSON, or not an object with an `entries` array (a top-level array is the old shape: tell the user it is no longer loaded and offer to wrap it as `{ "$schema": ..., "entries": [...] }`); verify the new `id` does not duplicate any entry in `entries`.

## 4. Write and validate

1. If `<DATA_DIR>/common/talents.json` is missing, create it as `{ "entries": [] }`, with `"$schema"` set to the path of `schemas/talents.schema.json` relative to the file. Append the talent at the end of `entries`, leaving the other entries and keys as they are (UTF-8, 2-space indent, trailing newline).
2. Run validation from the repository root. It runs the app's checks on the catalog: JSON syntax, the schema, duplicate ids (against the Official talents and within the file, the first entry wins) and References in the text. It prints one line per warning (`<path>: <code> (<params>)`):

   ```sh
   pnpm validate:talent "<DATA_DIR>/common/talents.json"
   ```

3. Run the Translation coverage report (`.agents/skills/data-writing-rules.md`) and look at its `missing` item whose `file` is `common/talents.json` and whose field paths start with `<id>.`.
4. Done means:
   - `pnpm validate:talent` exits `0`;
   - if English was added, no `missing` field for the new talent; without English, its `missing` fields are exactly its French free text (`<id>.name`, `<id>.description`).

   On a warning or a field missing English, fix it (confirming content changes with the user) and re-run steps 2 and 3.

5. Reply concisely with the saved path, confirm validation passed, say whether the talent has English, and remind the user to click **Actualiser** (**Refresh**) in `dm-display` to see the talent in the **Talents** tab with its `Custom` badge.
