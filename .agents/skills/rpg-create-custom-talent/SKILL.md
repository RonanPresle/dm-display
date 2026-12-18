---
name: rpg-create-custom-talent
description: Interactively create and validate a homebrew Genesys RPG talent JSON entry in DATA_DIR/common/talents/custom/, with optional English, rules markup and duplicate-ID checks. Use when designing, drafting, or adding a custom talent for dm-display.
---

# RPG Create Custom Talent

Interactively author a custom Genesys talent in `<DATA_DIR>/common/talents/custom/<file>.json` and validate it with `pnpm validate:talent`. Default all Q&A and RPG content to French unless the user explicitly asks for another language.

## 1. Resolve `DATA_DIR` and inspect existing data

1. Read `DATA_DIR` from the repository `.env` file first; fall back to the `DATA_DIR` environment variable.
2. Verify the resolved path exists and is a readable directory. If `DATA_DIR` is unset, empty, or unreadable, stop and ask the user for the path instead of guessing.
3. Inspect existing optional folders (missing or empty directories are normal and must not block creation):
   - **Official talents (`<DATA_DIR>/common/talents/*.json`)** and **custom talents (`<DATA_DIR>/common/talents/custom/*.json`)**: collect every existing talent `id` (normalized lowercase) to detect collisions, and list existing regular `.json` files in `talents/custom/` so the user can choose to append to an existing file or create a new one.
   - **Shared rules (`<DATA_DIR>/common/rules/states.json` and `qualities.json`)**: if present, list their entry IDs for valid inline markup (types `states` and `qualities`).

## 2. Interactive Q&A

Ask concise questions (French by default) to fill every field of a talent entry in `schemas/talents.schema.json`, the JSON Schema of a talent file, following `.agents/skills/data-writing-reference.md` for free text, game wording and markup. What the schema does not say:

- **`id`**: propose a kebab-case slug derived from the name. Check it at once against every id collected in step 1 (case-insensitive, official and custom files): a custom talent never reuses an existing id, so pick another on a collision.
- **`description`**: GFM Markdown; raw HTML is escaped, so write none. Cite a rule with `[[type:id]]` or `[[type:id|display]]` (e.g. `[[states:disoriented]]`, `[[qualities:pierce|Pierce 2]]`) only for an id found in step 1.
- **`source`**: the campaign or setting label, omitted when there is none.
- Leave out `isCustom`: the server sets it for files in `<DATA_DIR>/common/talents/custom/`.
- **Offer English**: once the French talent is settled, ask whether to add English. If yes, translate `name` and `description` following the reference.

## 3. Choose target file, preview, and confirm

1. Ask whether to append to an existing `<DATA_DIR>/common/talents/custom/<file>.json` or create a new `<slug>.json` inside `<DATA_DIR>/common/talents/custom/`.
2. Enforce safe filename rules (matching `server/src/paths.ts`): `<file>.json` must end with `.json`, must not start with `.`, and must not contain `/`, `\`, `..`, or `\0`.
3. Show the full JSON entry preview, the exact target path, and whether the file will be created or appended to. Ask for explicit confirmation before writing.
4. Check filesystem safety without following symlinks (`lstat`):
   - **Never delete existing files** and **never silently overwrite** an existing file or talent entry.
   - Ensure `<DATA_DIR>/common`, `<DATA_DIR>/common/talents` and `<DATA_DIR>/common/talents/custom` exist as regular directories (create if missing; stop and warn if any is a file or symlink).
   - If the target file already exists: stop and warn if it is a directory, symlink, invalid JSON, or not an object with an `entries` array (a top-level array is the old shape: tell the user it is no longer loaded and offer to wrap it as `{ "$schema": ..., "entries": [...] }`); verify the new `id` does not duplicate any entry in `entries` before appending.

## 4. Write and validate

1. Write the updated file (UTF-8, 2-space indent, trailing newline): `{ "$schema": "<path to schemas/talents.schema.json, relative to the file>", "entries": [...] }`. A new file starts with `$schema`; appending adds the talent to `entries`. Write it to `<DATA_DIR>/common/talents/custom/<file>.json`.
2. Run validation from the repository root (checks JSON syntax, the schema, and duplicate ids within the file and across official and custom talent files):

   ```sh
   pnpm validate:talent "<DATA_DIR>/common/talents/custom/<file>.json"
   ```

3. If English was added, run `pnpm validate:translations --json` from the repository root (it reads `DATA_DIR` like step 1); the JSON report is the last line of output. Its `missing` array lists every item with French and no English; look for an entry with `file` = `common/talents/custom/<file>.json` and a field path starting with `<id>.`.
4. Done means: `pnpm validate:talent` exits `0` and, if English was added, no `missing` field for the new talent. Fix anything else (confirming content changes with the user) and re-run.
5. Reply concisely with the saved path, confirm validation passed, and remind the user to click **Refresh** in `dm-display` to see the talent in the **Talents** tab with its `Custom` badge.
