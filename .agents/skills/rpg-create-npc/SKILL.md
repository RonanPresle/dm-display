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
3. **Cover all `npcSchema` fields (`shared/src/npc-schema.ts`)**:
   - Free text fields (`name`, `abilities[].name`, `abilities[].description`, `weapons[].name`, each `equipment` item, `notes`, `talents[].note`) take a non-empty trimmed French string, or `{ "fr": ..., "en": ... }` with at least one of them. Write French; offer to add English afterwards, and keep people's names untranslated.
   - `name`: free text.
   - `type`: `"minion" | "rival" | "nemesis"`.
   - `characteristics`: `{ brawn, agility, intellect, cunning, willpower, presence }`, each an integer `1..6`.
   - `soak`: integer `>= 0`.
   - `woundThreshold`: integer `>= 1`.
   - `strainThreshold`: optional integer `>= 1` (typically set for `nemesis`, omitted for `minion` and `rival`).
   - `defense`: `{ melee, ranged }`, each an integer `>= 0`.
   - `skills`: array of `{ id, rank? }`, `id` being a Skill id from `common/skills.json` (`rank` integer `>= 1`, omitted for minion group skills; default `[]`).
   - `talents`: array of `{ id, rank?, note? }`, `id` being a talent id from `common/talents/`. A ranked talent needs `rank`; an unranked one must not have it. `note` is optional free text shown after the talent (default `[]`).
   - `abilities`: array of `{ name, description }` (free text; default `[]`).
   - `weapons`: array of `{ name, skill, damage, critical?, range, qualities }` (`name` free text; `skill` a Skill id; `damage` integer `>= 0`; `critical` optional integer `>= 1`; `range` one of `engaged`, `short`, `medium`, `long`, `extreme`; `qualities` array of `{ id, rating? }`, `id` being a `qualities` rule id, default `[]`; weapons default `[]`).
   - `equipment`: array of free text (default `[]`).
   - `portrait`: optional path, relative to `<DATA_DIR>/worlds/<world>/images/`, of an existing supported image (e.g. `capitaine.png` or `pnj/capitaine.png`). Segments are separated by `/`; each segment is non-empty and contains no `\`, `..`, `\0`, or leading `.`. Set `portrait` only to a file that exists under `worlds/<world>/images/`; omit it when none is chosen.
   - `notes`: optional GM notes (free text).
4. **Ids and markup**:
   - Skills, talents and qualities are listed by id, never by name and never with `[[...]]` markup. **Never invent IDs** that were not found in step 2: ask the user, or propose adding the Skill, talent or quality first.
   - Free text may still cite a rule or talent with `[[type:id]]` or `[[type:id|display]]` (e.g. `[[states:staggered]]`, `[[talents:adversary|Adversary 2]]`) when the id exists; otherwise write plain text.

## 4. Preview and confirm before writing

1. Derive a safe lowercase slug filename `<slug>.json` from the NPC name (non-empty ASCII kebab-case, matching `server/src/paths.ts` safe-segment rules: no `/`, `\`, `..`, `\0`, or leading `.`). If a safe slug cannot be derived, ask the user for one. Target path: `<DATA_DIR>/worlds/<world>/npcs/<slug>.json`.
2. Show the full JSON preview and exact target path, and ask the user for explicit confirmation before writing.
3. Before writing, check filesystem safety without following symlinks (`lstat`):
   - **Never delete existing files.**
   - **`npcs/` directory**: if `<DATA_DIR>/worlds/<world>/npcs` does not exist, create it; if it exists as a file or symlink rather than a directory, stop and warn the user.
   - **Overwrite protection**: if `<DATA_DIR>/worlds/<world>/npcs/<slug>.json` already exists, **never** overwrite it silently. Stop and warn if it is a directory or symlink; otherwise ask for explicit confirmation to overwrite or offer a different slug.

## 5. Write and validate

1. Write the confirmed NPC as formatted UTF-8 JSON (2-space indent, trailing newline) to `<DATA_DIR>/worlds/<world>/npcs/<slug>.json`.
2. Run validation from the repository root (checks JSON syntax, `npcSchema`, and `portrait` file resolution in `worlds/<world>/images/`; it does not check that ids exist, so also load the NPC in dm-display or `GET /api/npcs` and fix any unknown-id warning):

   ```sh
   pnpm validate:npc "<DATA_DIR>/worlds/<world>/npcs/<slug>.json"
   ```

3. If `pnpm validate:npc` reports any error, fix the JSON (confirming any stat or content changes with the user if needed) and re-run `pnpm validate:npc` until it exits `0`.
4. Reply concisely with the saved path, confirm validation passed, and remind the user to click **Refresh** in `dm-display` to load the new NPC.
