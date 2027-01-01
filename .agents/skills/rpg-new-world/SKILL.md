---
name: rpg-new-world
description: Scaffold a new dm-display RPG world directory (npcs/, images/, and French GFM scenario.md) inside DATA_DIR in one shot. Use when creating or initializing a new campaign world.
---

# RPG New World

Scaffold `<DATA_DIR>/worlds/<world>/` in one shot with `npcs/`, `images/`, and `scenario.md` from `.agents/skills/rpg-scenario-template/template.md`. Default all RPG content to French unless the user explicitly asks for another language.

## 1. Resolve `DATA_DIR`

1. Use the `DATA_DIR` environment variable; when it is unset or empty, read `DATA_DIR` from the repository `.env` file.
2. Verify the resolved path exists and is a readable directory.
3. If `DATA_DIR` is unset, empty, or unreadable, stop and ask the user for the path instead of guessing.

The GM screen writes the same tree, and may rewrite a file at any time: see "Files the GM screen writes too" in `.agents/skills/data-writing-rules.md`. A folder written before the GM screen could edit it is converted first: `pnpm format:data`, with the server stopped.

## 2. Validate the world name

1. Ask for the target world directory name if the user did not provide one.
2. Enforce the same path-safety rules as `server/src/storage/paths.ts`:
   - Must be non-empty.
   - Must not start with `.`.
   - Must not contain `..`, `/`, `\`, or null bytes (`\0`).
3. If the name fails validation, explain why and ask for a valid world directory name.

## 3. Check filesystem and overwrite safety

Target layout:

- `<DATA_DIR>/worlds/<world>/npcs/`
- `<DATA_DIR>/worlds/<world>/images/`
- `<DATA_DIR>/worlds/<world>/scenario.md`

Before writing anything:

- **Never delete existing files.**
- **Non-directory collisions**: inspect `<DATA_DIR>/worlds`, `<DATA_DIR>/worlds/<world>`, `<DATA_DIR>/worlds/<world>/npcs`, and `<DATA_DIR>/worlds/<world>/images` without following symlinks (`lstat`). If any of them already exists as a non-directory (file or symlink), stop and warn the user.
- **Existing world directory**: if `<DATA_DIR>/worlds/<world>/` already exists as a directory, safely create only any missing `npcs/` and `images/` subdirectories without touching existing files.
- **Existing `scenario.md`**: if `<DATA_DIR>/worlds/<world>/scenario.md` already exists, **never** overwrite it silently. If it is a directory or symlink rather than a regular file, stop and warn the user; otherwise ask for explicit confirmation before replacing it.

## 4. Scaffold the world (one-shot)

1. Create `<DATA_DIR>/worlds/`, `<DATA_DIR>/worlds/<world>/`, `<DATA_DIR>/worlds/<world>/npcs/`, and `<DATA_DIR>/worlds/<world>/images/` as needed.
2. Unless an existing `scenario.md` was kept unchanged:
   - Read `.agents/skills/rpg-scenario-template/template.md`.
   - Replace `{{WORLD_TITLE}}` with the world's display title (or the world directory name if no display title was given).
   - Keep all sections as clean GitHub Flavored Markdown (GFM), including the `- [ ]` task list under `TODOs`.
   - Keep French by default; translate headings and prompts only if the user explicitly requested another language.
   - If the user supplied world or scenario context (pitch, setting, NPCs, scenes, etc.), fill in the relevant sections directly; otherwise leave the placeholder prompts ready to complete.
   - Write `<DATA_DIR>/worlds/<world>/scenario.md` as a regular UTF-8 file with LF line endings and one trailing newline.

## 5. Report

Reply concisely with the scaffolded paths (noting whether `scenario.md` was created, replaced, or kept), and remind the user they can click **Refresh** in `dm-display` to load the new world (`hasScenario: true`).
