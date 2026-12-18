---
name: rpg-add-illustration
description: Interactively add an Illustration (a catalogued picture: map, place, NPC, lore or handout) to a dm-display World or to Common. Copies an image file (e.g. a ChatGPT download) into the scope's images/ folder, appends its entry to illustrations.json and validates the catalog. Use when adding, cataloguing or registering an image for the Illustrations page.
---

# RPG Add Illustration

Interactively add one entry to `<DATA_DIR>/worlds/<world>/illustrations.json` or `<DATA_DIR>/common/illustrations.json`, copying the image into the scope's `images/` folder, then validate with `pnpm validate:illustrations`. Default all Q&A to French unless the user explicitly asks for another language. Catalog format: `docs/illustrations.md` and `schemas/illustrations.schema.json`; vocabulary: ADR 0004 (an Illustration is a catalogued picture; any other file in `images/` is only an image).

## 1. Resolve `DATA_DIR`

1. Read `DATA_DIR` from the repository `.env` file first; fall back to the `DATA_DIR` environment variable.
2. Verify the path exists and is a readable directory. If `DATA_DIR` is unset, empty, or unreadable, stop and ask the user for the path instead of guessing.

## 2. Choose the scope and the source file

1. Ask the **scope**: a World or Common. For a World, list the immediate subdirectories of `<DATA_DIR>/worlds/` whose name does not start with `.`, and let the user pick one. If none exists, or the user wants a new one, suggest `rpg-new-world` first.
2. Enforce the safe-segment rules of `server/src/paths.ts` on the world name: non-empty, no leading `.`, no `..`, `/`, `\`, or `\0`; `<DATA_DIR>/worlds/<world>` must be a regular directory (`lstat`, not a file or symlink).
3. Ask for the **source file**: either a path on disk (e.g. a ChatGPT download in `~/Downloads`) or a file already under the scope's `images/` folder. Check with `lstat` that it is a regular file (not a directory or symlink) with a supported extension: `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.avif`. If the user has no image yet, suggest `rpg-chatgpt-image-prompt` to craft a prompt.

## 3. Ask the entry fields

1. **Category**: one of `map`, `place`, `npc`, `lore`, `handout` (Cartes, Lieux, PNJ, Univers, Aides de jeu). The category is never inferred from the folder: always ask or confirm.
2. **French title**: non-empty, trimmed. It is shown on screen and must not leak a filename or a spoiler.
3. **English title**: offer it. Follow the shared translation rules of ADR 0003 (`docs/adr/0003-translation-model.md`): people's names stay untranslated, places and factions are translated only when meaningful. Store a plain French string when the user declines English, otherwise `{ "fr": ..., "en": ... }`.
   - The shared translation reference file of ADR 0003 (issue #300) does not exist yet: use the ADR rules above, and switch to that file once it lands in `.agents/skills/`.
4. **Destination file** (`file`): the path relative to the scope's `images/`. Propose `<category>/<name>` (e.g. `maps/tavern.png`; the folder is a convention only, subfolders are free), with `<name>` a lowercase ASCII kebab-case version of the title plus the source extension. Each segment must be non-empty, without `\`, `..`, `\0` or a leading `.`; never absolute.
5. **Id**: propose a slug from the title (lowercase ASCII kebab-case, matching `^[a-z0-9][a-z0-9_-]*$`). Ids are unique across **all** of DATA_DIR (Common and every World), so check before proposing: read `<DATA_DIR>/common/illustrations.json` and every `<DATA_DIR>/worlds/*/illustrations.json` that exists, collect every `entries[].id`, and if the slug is taken, ask for another or suggest a suffixed one. A duplicate would flag both entries unresolvable for Scenario references.

## 4. Preview and confirm before writing

Show the user: the scope, the copy source and destination (`<scope>/images/<file>`), and the exact JSON entry to append. Ask for explicit confirmation. Then check safety without following symlinks (`lstat`):

- **Never delete or move files.** The source is copied, never moved: it stays where it is.
- If the destination file already exists, never overwrite it silently: ask for confirmation, or propose another `file`. If it is the same file as the source (the image is already in place), skip the copy.
- Create missing `images/` subfolders. If `images/` or a subfolder exists as a file or symlink, stop and warn.
- An existing catalog that is a directory, a symlink, invalid JSON, or not an object with an `entries` array: stop and warn instead of rewriting it.

## 5. Copy, write and validate

1. Copy the image to `<scope>/images/<file>` (`cp`, not `mv`). The image must exist before the entry: a missing file drops the entry with a warning.
2. Append the entry to `entries`, in UTF-8 JSON with a 2-space indent and a trailing newline: `{ "id", "file", "title", "category" }` with `title` as decided in step 3. If the catalog is missing, create it as `{ "$schema": "<path to schemas/illustrations.schema.json, relative to the catalog file>", "entries": [ ... ] }`. When appending, keep `$schema` and every existing entry untouched.
3. Run from the repository root:

   ```sh
   pnpm validate:illustrations
   ```

4. If it reports any warning, fix the entry (confirming content changes with the user) and re-run until it exits `0`. A duplicate id warning on an entry that is not yours points to a pre-existing problem: report it rather than editing the other entry silently.
5. Reply concisely with the catalog path, the entry id, and that validation passed, and remind the user to click **Actualiser** in `dm-display` to load the new Illustration.
