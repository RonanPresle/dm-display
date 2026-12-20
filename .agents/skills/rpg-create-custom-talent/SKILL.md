---
name: rpg-create-custom-talent
description: Interactively create and validate a homebrew Genesys RPG talent JSON entry in DATA_DIR/common/talents/, with optional English, rule References and duplicate-ID checks. Use when designing, drafting, or adding a custom talent for dm-display.
---

# RPG Create Custom Talent

Interactively author a custom Genesys talent in `<DATA_DIR>/common/talents/<file>.json` and validate it with `pnpm validate:talent`. Default all Q&A and RPG content to French unless the user explicitly asks for another language.

## 1. Resolve `DATA_DIR` and inspect existing data

1. Resolve `DATA_DIR` as `.agents/skills/data-writing-rules.md` says.
2. Inspect existing optional folders (missing or empty directories are normal and must not block creation):
   - **Official talents (`GET /api/talents`, `isCustom: false`)** and **Custom talents (`<DATA_DIR>/common/talents/*.json`)**: collect every existing talent `id` (normalized lowercase) to detect collisions, and list existing regular `.json` files in `<DATA_DIR>/common/talents/` (Custom talents only) so the user can choose to append to an existing file or create a new one.
   - **Rules**: the Official states and qualities (`GET /api/rules`) and the Custom ones of `<DATA_DIR>/common/rules/states.json` and `qualities.json`: list their ids, the only `states` and `qualities` ids a Reference may cite.

## 2. Interactive Q&A

Ask concise questions (French by default) to fill every field of a talent entry in `schemas/talents.schema.json`, the JSON Schema of a talent file, following `.agents/skills/data-writing-rules.md` for free text, game wording and References. What the schema does not say:

- **`id`**: propose a kebab-case slug derived from the name. Check it at once against every id collected in step 1 (case-insensitive, Official and Custom): a Custom talent never reuses an existing id, so pick another on a collision.
- **`description`**: GFM Markdown; raw HTML is escaped, so write none. Its References use ids found in step 1 (e.g. `[[states:disoriented]]`, `[[qualities:pierce|Pierce 2]]`).
- **`source`**: the campaign or setting label, omitted when there is none.
- Leave out `isCustom`: the server sets it for files in `<DATA_DIR>/common/talents/`.
- **Offer English**: once the French talent is settled, ask whether to add English. If yes, translate `name` and `description` following the data-writing rules.

## 3. Choose target file, preview, and confirm

1. Ask whether to append to an existing `<DATA_DIR>/common/talents/<file>.json` or create a new `<slug>.json` inside `<DATA_DIR>/common/talents/`.
2. Enforce safe filename rules (matching `server/src/paths.ts`): `<file>.json` must end with `.json`, must not start with `.`, and must not contain `/`, `\`, `..`, or `\0`.
3. Show the full JSON entry preview, the exact target path, and whether the file will be created or appended to. Ask for explicit confirmation before writing.
4. Check filesystem safety without following symlinks (`lstat`):
   - **Never delete existing files** and **never silently overwrite** an existing file or talent entry.
   - Ensure `<DATA_DIR>`, `<DATA_DIR>/common` and `<DATA_DIR>/common/talents` exist as regular directories (create if missing; stop and warn if any is a file or symlink).
   - If the target file already exists: stop and warn if it is a directory, symlink, invalid JSON, or not an object with an `entries` array (a top-level array is the old shape: tell the user it is no longer loaded and offer to wrap it as `{ "$schema": ..., "entries": [...] }`); verify the new `id` does not duplicate any entry in `entries` before appending.

## 4. Write and validate

1. Write the updated file (UTF-8, 2-space indent, trailing newline): `{ "$schema": "<path to schemas/talents.schema.json, relative to the file>", "entries": [...] }`. A new file starts with `$schema`; appending adds the talent to `entries`. Write it to `<DATA_DIR>/common/talents/<file>.json`.
2. Run validation from the repository root. It runs the app's checks on the file: JSON syntax, the schema, duplicate ids (against the Official talents and the Custom talent files, the first file in name order wins) and References in the text. It prints one line per warning (`<path>: <code> (<params>)`):

   ```sh
   pnpm validate:talent "<DATA_DIR>/common/talents/<file>.json"
   ```

3. Run the Translation coverage report (`.agents/skills/data-writing-rules.md`) and look at its `missing` item whose `file` is `common/talents/<file>.json` and whose field paths start with `<id>.`.
4. Done means:
   - `pnpm validate:talent` exits `0`;
   - if English was added, no `missing` field for the new talent; without English, its `missing` fields are exactly its French free text (`<id>.name`, `<id>.description`).

   On a warning or a field missing English, fix it (confirming content changes with the user) and re-run steps 2 and 3.

5. Reply concisely with the saved path, confirm validation passed, say whether the talent has English, and remind the user to click **Actualiser** (**Refresh**) in `dm-display` to see the talent in the **Talents** tab with its `Custom` badge.
