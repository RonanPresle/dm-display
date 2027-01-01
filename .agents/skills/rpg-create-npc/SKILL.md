---
name: rpg-create-npc
description: Interactively create and validate a Genesys RPG NPC JSON file for a dm-display world inside DATA_DIR, with Skills, talents and qualities by id, optional English text and portrait selection. Use when creating, designing, or drafting a new NPC or adversary stat block.
---

# RPG Create NPC

Interactively create `<DATA_DIR>/worlds/<world>/npcs/<slug>.json` and validate it with `pnpm validate:npc`. Default all Q&A and RPG content to French unless the user explicitly asks for another language.

## 1. Resolve `DATA_DIR` and choose the world

1. Resolve `DATA_DIR` as `.agents/skills/data-writing-rules.md` says. The GM screen writes the same files: follow "Files the GM screen writes too" there. A folder written before the GM screen could edit it is converted first: `pnpm format:data`, with the server stopped.
2. List existing World directories in `<DATA_DIR>/worlds/`: immediate subdirectories whose name does not start with `.`.
3. Ask the user to pick an existing world (if not already given). If no playable world exists, or if the user wants a new world, suggest running `rpg-new-world` first instead of creating a half-scaffolded world.
4. Enforce the same path-safety rules as `server/src/storage/paths.ts` on the chosen world name:
   - Must be non-empty, must not start with `.`, and must not contain `..`, `/`, `\`, or `\0`.
   - Verify `<DATA_DIR>/worlds/<world>` exists as a regular directory (`lstat`, not a file or symlink). If validation fails, explain why and ask for a valid world.

## 2. Inspect Skills, shared rules, talents, and world images

Before drafting stats, inspect the data available (missing or empty files are normal and must not block creation, but an id you cannot find becomes a warning):

- **Skills (`GET /api/skills`: Official Skills, then the Custom ones of `<DATA_DIR>/common/skills.json`)**: list the Skill ids with their names; NPC `skills` and weapon `skill` use these ids.

- **Rules (`GET /api/rules`: the Official states and qualities, then the Custom ones of `<DATA_DIR>/common/rules/states.json` and `qualities.json`)**: inspect their ids: `qualities` ids go in weapon `qualities`, `states` ids in References (`[[states:id]]`).
- **Talents**: the Official talents (`GET /api/talents`, `isCustom: false`) and the Custom ones (`<DATA_DIR>/common/talents.json`): inspect talent IDs.
- **World images (`<DATA_DIR>/worlds/<world>/images/`)**: if present, list regular files (non-hidden, non-symlink) matching supported image extensions (`.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.avif`) so the user can pick an existing portrait or leave `portrait` unset. Search subfolders too: `images/` may be organised in any folders.

## 3. Adaptive interactive Q&A

1. **Opening questions**: ask for any missing basics first:
   - Target **world** (if not chosen in step 1)
   - **Concept / role / name**
   - **Adversary type**: `minion`, `rival`, or `nemesis`
2. **Choose workflow mode**: ask whether the user prefers:
   - **Proposed stat block (fast)**: draft a complete, balanced Genesys stat block matching the concept and adversary type, then iterate on tweaks; or
   - **Step-by-step Q&A**: walk through each stat block section one by one (characteristics & derived stats, skills, talents & abilities, weapons & equipment, portrait & notes).
3. **Fill every field of `schemas/npc.schema.json`**, the JSON Schema of an NPC file, following `.agents/skills/data-writing-rules.md` for ids, free text and names. What the schema does not say:
   - `abilities[].description`, `talents[].note` and `notes` are GFM Markdown (see the data-writing rules; a pipe inside a table row is `\|`).
   - `strainThreshold` is typically set for a `nemesis` and omitted for a `minion` or `rival`; a minion's group skills have no `rank`.
   - A talent's `rank` follows its `ranked` flag in the talent list: a ranked talent needs it, an unranked one has none.
   - `portrait` is a path relative to `<DATA_DIR>/worlds/<world>/images/` of an image found in step 2 (e.g. `capitaine.png` or `pnj/capitaine.png`); omit it when none is chosen. A portrait the user has outside `images/` is copied (never moved, never over a file) into `images/pnj/`, where the screen puts portraits.
4. **Offer English**: once the French stat block is settled, ask whether to add English. If yes, translate every free-text field following the data-writing rules.

## 4. Preview and confirm before writing

1. Derive the filename `<slug>.json` from the NPC name with the slug rule of `.agents/skills/data-writing-rules.md`. A name already in `npcs/` or in `<DATA_DIR>/.trash/worlds/<world>/npcs/` is taken, ignoring case: a new NPC gets the next suffix. Target path: `<DATA_DIR>/worlds/<world>/npcs/<slug>.json`.
2. Show the full JSON preview and exact target path, and ask the user for explicit confirmation before writing.
3. Before writing, check filesystem safety without following symlinks (`lstat`):
   - **Never delete existing files.**
   - **`npcs/` directory**: if `<DATA_DIR>/worlds/<world>/npcs` does not exist, create it; if it exists as a file or symlink rather than a directory, stop and warn the user.
   - **Overwrite protection**: if `<DATA_DIR>/worlds/<world>/npcs/<slug>.json` already exists, **never** overwrite it silently. Stop and warn if it is a directory or symlink; otherwise ask whether the user means to change that NPC (it keeps its file name) or to add another (next suffix), and overwrite only on explicit confirmation.

## 5. Write and validate

1. Write the confirmed NPC as formatted UTF-8 JSON (2-space indent, trailing newline) to `<DATA_DIR>/worlds/<world>/npcs/<slug>.json`. Its first key is `"$schema"`: the path from the NPC file's folder to `schemas/npc.schema.json` in this repository (`path.relative`).
2. Run validation from the repository root. It runs the app's checks on the file: JSON syntax, the schema, that every Skill, talent and quality id exists, talent `rank` against `ranked`, References in the text, and that `portrait` is a supported image in `worlds/<world>/images/`. It prints one line per warning (`<path>: <code> (<params>)`):

   ```sh
   pnpm validate:npc "<DATA_DIR>/worlds/<world>/npcs/<slug>.json"
   ```

3. Run the Translation coverage report (`.agents/skills/data-writing-rules.md`) and look at its `missing` items whose `file` is `worlds/<world>/npcs/<slug>.json`.
4. Done means:
   - `pnpm validate:npc` exits `0` (no warning on the NPC);
   - if English was added, no `missing` item for the file; without English, its `missing` fields are exactly the French free text.

   On a warning or a field missing English, fix it (confirming stat or content changes with the user) and re-run steps 2 and 3.

5. Reply concisely with the saved path, confirm validation passed, say whether the NPC has English, and remind the user to click **Actualiser** (**Refresh**) in `dm-display` to load the new NPC.
