---
name: rpg-create-npc
description: Interactively create and validate a Genesys RPG NPC JSON file for a dm-display world inside DATA_DIR, with Skills, talents and qualities by id, optional English text and portrait selection. Use when creating, designing, or drafting a new NPC or adversary stat block.
---

# RPG Create NPC

Interactively create `<DATA_DIR>/worlds/<world>/npcs/<slug>.json` and validate it with `pnpm validate:npc`. Default all Q&A and RPG content to French unless the user explicitly asks for another language.

## 1. Resolve `DATA_DIR` and choose the world

1. Read `DATA_DIR` from the repository `.env` file first; fall back to the `DATA_DIR` environment variable.
2. Verify the resolved path exists and is a readable directory. If `DATA_DIR` is unset, empty, or unreadable, stop and ask the user for the path instead of guessing.
3. List existing World directories in `<DATA_DIR>/worlds/`: immediate subdirectories whose name does not start with `.`.
4. Ask the user to pick an existing world (if not already given). If no playable world exists, or if the user wants a new world, suggest running `rpg-new-world` first instead of creating a half-scaffolded world.
5. Enforce the same path-safety rules as `server/src/paths.ts` on the chosen world name:
   - Must be non-empty, must not start with `.`, and must not contain `..`, `/`, `\`, or `\0`.
   - Verify `<DATA_DIR>/worlds/<world>` exists as a regular directory (`lstat`, not a file or symlink). If validation fails, explain why and ask for a valid world.

## 2. Inspect Skills, shared rules, talents, and world images

Before drafting stats, inspect the data available (missing or empty files are normal and must not block creation, but an id you cannot find becomes a warning):

- **Skills (`<DATA_DIR>/common/skills.json`)**: list the Skill ids (`entries[].id`) with their names; NPC `skills` and weapon `skill` use these ids.

- **Shared rules (`<DATA_DIR>/common/rules/states.json` and `qualities.json`)**: if present, inspect their entry IDs: `qualities` ids go in weapon `qualities`, `states` ids in `[[states:id]]` markup.
- **Shared talents (`<DATA_DIR>/common/talents/*.json` and optional `<DATA_DIR>/common/talents/custom/*.json`)**: if present, inspect talent IDs.
- **World images (`<DATA_DIR>/worlds/<world>/images/`)**: if present, list regular files (non-hidden, non-symlink) matching supported image extensions (`.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.avif`) so the user can pick an existing portrait or leave `portrait` unset. Search subfolders too: `images/` may be organised in any folders.

## 3. Adaptive interactive Q&A

1. **Opening questions**: ask for any missing basics first:
   - Target **world** (if not chosen in step 1)
   - **Concept / role / name**
   - **Adversary type**: `minion`, `rival`, or `nemesis`
2. **Choose workflow mode**: ask whether the user prefers:
   - **Proposed stat block (fast)**: draft a complete, balanced Genesys stat block matching the concept and adversary type, then iterate on tweaks; or
   - **Step-by-step Q&A**: walk through each stat block section one by one (characteristics & derived stats, skills, talents & abilities, weapons & equipment, portrait & notes).
3. **Fill every field of `schemas/npc.schema.json`**, the JSON Schema of an NPC file, following `.agents/skills/data-writing-reference.md` for ids, free text and names. What the schema does not say:
   - `strainThreshold` is typically set for a `nemesis` and omitted for a `minion` or `rival`; a minion's group skills have no `rank`.
   - A talent's `rank` follows its `ranked` flag in the talent list: a ranked talent needs it, an unranked one has none.
   - `portrait` is a path relative to `<DATA_DIR>/worlds/<world>/images/` of an image found in step 2 (e.g. `capitaine.png` or `pnj/capitaine.png`); omit it when none is chosen.
4. **Offer English**: once the French stat block is settled, ask whether to add English. If yes, translate every free-text field following the reference.

## 4. Preview and confirm before writing

1. Derive a safe lowercase slug filename `<slug>.json` from the NPC name (non-empty ASCII kebab-case, matching `server/src/paths.ts` safe-segment rules: no `/`, `\`, `..`, `\0`, or leading `.`). If a safe slug cannot be derived, ask the user for one. Target path: `<DATA_DIR>/worlds/<world>/npcs/<slug>.json`.
2. Show the full JSON preview and exact target path, and ask the user for explicit confirmation before writing.
3. Before writing, check filesystem safety without following symlinks (`lstat`):
   - **Never delete existing files.**
   - **`npcs/` directory**: if `<DATA_DIR>/worlds/<world>/npcs` does not exist, create it; if it exists as a file or symlink rather than a directory, stop and warn the user.
   - **Overwrite protection**: if `<DATA_DIR>/worlds/<world>/npcs/<slug>.json` already exists, **never** overwrite it silently. Stop and warn if it is a directory or symlink; otherwise ask for explicit confirmation to overwrite or offer a different slug.

## 5. Write and validate

1. Write the confirmed NPC as formatted UTF-8 JSON (2-space indent, trailing newline) to `<DATA_DIR>/worlds/<world>/npcs/<slug>.json`. Its first key is `"$schema"`: the path from the NPC file's folder to `schemas/npc.schema.json` in this repository (`path.relative`).
2. Run validation from the repository root (checks JSON syntax, the schema, and that `portrait` resolves in `worlds/<world>/images/`):

   ```sh
   pnpm validate:npc "<DATA_DIR>/worlds/<world>/npcs/<slug>.json"
   ```

   It does not check ids: a Skill, talent or quality id missing from the data, or a talent `rank` that does not match `ranked`, shows as a warning on the NPC in dm-display (Avertissements drawer) or in `GET /api/npcs`.

3. If English was added, run `pnpm validate:translations --json` from the repository root (it reads `DATA_DIR` like step 1); the JSON report is the last line of output. Its `missing` array lists every item with French and no English; filter it on `file` = `worlds/<world>/npcs/<slug>.json`.
4. Done means: `pnpm validate:npc` exits `0`, no id warning on the NPC, and, if English was added, no `missing` entry for the file. Fix anything else (confirming stat or content changes with the user) and re-run.
5. Reply concisely with the saved path, confirm validation passed, and remind the user to click **Refresh** in `dm-display` to load the new NPC.
