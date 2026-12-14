# Moving DATA_DIR to the `common/` + `worlds/` layout

The server reads only the `common/` + `worlds/` layout
([ADR 0002](adr/0002-data-dir-layout.md)); there is no period where it reads
both. Move the real DATA_DIR once, by hand, when you update to the version that
ships this layout. Paths below are relative to DATA_DIR.

## Before you start

- [ ] Stop the dev server (`pnpm dev`).
- [ ] Back up DATA_DIR (copy the whole folder), or make sure your sync tool keeps
      older versions.

## Shared data to `common/`

- [ ] Create `common/`.
- [ ] Move `rules/` to `common/rules/`. Keep only `states.json`, `qualities.json` and `critical-injuries.json` there (any other file is ignored with a warning); a `label` field is ignored.
- [ ] Move `talents/` (with its `custom/` subfolder) to `common/talents/`.
- [ ] Move the root `music.json`, if any, to `common/music.json`.
- [ ] Create `common/images/` (empty for now; it holds images that belong to no
      single World).

## Each World to `worlds/`

- [ ] Create `worlds/`.
- [ ] Move every World folder (`<world>/`) to `worlds/<world>/`. Its
      `scenario.md`, `npcs/` and `music.json` stay where they are inside it.
- [ ] In each World, rename `assets/` to `images/`. You may sort its files into
      subfolders.
- [ ] If you moved a portrait into a subfolder of `images/`, update that NPC's
      `portrait` to the path relative to `images/` (for example
      `"portrait": "pnj/capitaine.png"`). Portraits left at the top of
      `images/` keep their filename.

## Check

- [ ] DATA_DIR now holds only `common/` and `worlds/` (hidden files aside).
- [ ] `pnpm validate:npc "<DATA_DIR>/worlds/<world>/npcs/<npc>.json"` passes for each NPC that has a portrait.
- [ ] `pnpm validate:talent "<DATA_DIR>/common/talents/custom/<file>.json"` passes for each
      custom talent file.
- [ ] Existing talent files that are a top-level array are converted to
      `{ "entries": [...] }` (optionally with `$schema`), as they are
      otherwise rejected with a warning.
- [ ] Start `pnpm dev`: every World is listed, NPC portraits show, the warnings
      banner has no new entries, and the music bar lists the Common tracks.
