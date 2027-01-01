---
name: rpg-scenario-template
description: Generate a structured French GFM scenario.md template for a dm-display world from the colocated template.md. Use when initializing, preparing, or resetting a world's scenario notes inside DATA_DIR.
---

# RPG Scenario Template

Generate `<DATA_DIR>/worlds/<world>/scenario.md` in one shot from the colocated `template.md`. Default all RPG content to French unless the user explicitly asks for another language.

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

## 3. Check world directory and overwrite safety

Target file: `<DATA_DIR>/worlds/<world>/scenario.md`.

- **Missing world directory**: if `<DATA_DIR>/worlds/<world>/` does not exist yet, do **not** silently create a half-scaffolded world folder. Ask the user whether to:
  1. Scaffold the full world directory (`npcs/`, `images/`, and `scenario.md`, matching `rpg-new-world`), or
  2. Create only `worlds/<world>/scenario.md`.
- **Non-directory path**: if `<DATA_DIR>/worlds/<world>` already exists as a file or symlink rather than a directory, stop and warn the user.
- **Existing `scenario.md`**: if `<DATA_DIR>/worlds/<world>/scenario.md` already exists, **never** overwrite it silently. Ask for explicit confirmation before replacing it. If the existing path is a directory or symlink rather than a regular file, stop and warn the user.

## 4. Write `scenario.md` (one-shot)

1. Read `.agents/skills/rpg-scenario-template/template.md`.
2. Replace `{{WORLD_TITLE}}` with the world's display title (or the world directory name if no display title was given).
3. Keep all sections as clean GitHub Flavored Markdown (GFM), including the `- [ ]` task list under `TODOs`.
4. Keep French by default; translate headings and prompts only if the user explicitly requested another language.
5. If the user supplied scenario context (pitch, setting notes, NPCs, scenes, etc.), fill in the relevant sections directly; otherwise leave the placeholder prompts ready to complete.
6. Write `<DATA_DIR>/worlds/<world>/scenario.md` as a regular UTF-8 file with LF line endings and one trailing newline (and create `worlds/<world>/npcs/` and `worlds/<world>/images/` only if the user chose full scaffolding).

## 5. References

The Scénario Page turns two markups into links and fills its References column with what they cite:

- `[[npcs:<stem>]]` / `[[npcs:<stem>|<display>]]`: the NPC `worlds/<world>/npcs/<stem>.json` of the same World only.
- `[[illustrations:<id>]]` / `[[illustrations:<id>|<display>]]`: an Illustration of any World or Common, by its `illustrations.json` id (see `rpg-add-illustration`). Ids must be unique across DATA_DIR.

In a table row, write the pipe of a labelled Reference as `\|` (`[[npcs:<stem>\|<display>]]`), or it ends the cell.

When the user supplied NPCs or Illustrations, cite them this way (check that the NPC file exists and the id is in a catalog). A reference that resolves to nothing shows as plain text and raises a warning, so never invent a stem or an id.

## 6. Report

Reply concisely with the path written (and any directories scaffolded).
