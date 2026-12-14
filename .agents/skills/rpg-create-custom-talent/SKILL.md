---
name: rpg-create-custom-talent
description: Interactively create and validate a homebrew Genesys RPG talent JSON entry in DATA_DIR/common/talents/custom/, with optional rules markup and duplicate-ID checks. Use when designing, drafting, or adding a custom talent for dm-display.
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

Ask concise questions (French default; English translation optional) to cover every `talentSchema` field (`shared/src/talent-schema.ts`, documented in `docs/talents.md`):

- **Concept & name (`name`)**: French display name (non-empty trimmed string). Free text fields (`name`, `description`) are a plain French string, or `{ "fr": "…", "en": "…" }` when the user also wants English (see `docs/talents.md`).
- **`id`**: lowercase slug matching `^[a-z0-9][a-z0-9_-]*$` (propose a kebab-case slug derived from the name). Immediately check against all IDs collected in step 1 (case-insensitive) across `<DATA_DIR>/common/talents/*.json` and `<DATA_DIR>/common/talents/custom/*.json`; if it collides, warn the user and pick a unique `id` (custom talents must never duplicate official or custom IDs).
- **`tier`**: integer `1`–`5`.
- **`activation`**: one of:
  - `"passive"`
  - `"active-action"`
  - `"active-maneuver"`
  - `"active-incidental"`
  - `"active-incidental-out-of-turn"`
- **`ranked`**: boolean (`true` or `false`).
- **`source`** (optional): trimmed non-empty campaign/setting label (omit if none).
- **`description`**: non-empty trimmed GFM Markdown effect description in French (raw HTML is escaped; never include raw HTML).
- **English** (optional): ask whether the user also wants an English translation. If so, write each text field as `{ "fr": "…", "en": "…" }`, translating `name` and `description` separately and keeping markup tokens unchanged; otherwise keep plain French strings.
- Do **not** include an `isCustom` field in the JSON file—the server sets `isCustom: true` automatically for files inside `<DATA_DIR>/common/talents/custom/`.
- **Inline markup**: when `<DATA_DIR>/common/rules/` (or existing talents) contains matching entries, use `[[type:id]]` or `[[type:id|display]]` (e.g., `[[states:disoriented]]`, `[[qualities:pierce|Pierce 2]]`). **Never invent IDs** that were not found in step 1—use plain text when no matching rule exists.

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
2. Run validation from the repository root (checks JSON syntax, `talentFileSchema`, intra-file duplicates, and cross-file duplicates across official and custom talent files):

   ```sh
   pnpm validate:talent "<DATA_DIR>/common/talents/custom/<file>.json"
   ```

3. If `pnpm validate:talent` exits non-zero, fix the reported issues (confirming any content changes with the user) and re-run until it exits `0`.
4. Reply concisely with the saved path, confirm validation passed, and remind the user to click **Refresh** in `dm-display` to see the talent in the **Talents** tab with its `Custom` badge.
