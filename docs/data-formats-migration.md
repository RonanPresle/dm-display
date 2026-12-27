# Moving the real DATA_DIR to the new data formats

This checklist moves the real DATA_DIR to the data formats of [#185](https://github.com/RonanPresle/dm-display/issues/185) and [#187](https://github.com/RonanPresle/dm-display/issues/187): Skills, the talent catalog, rule files, music files and NPC files, with optional English ([ADR 0003](adr/0003-translation-model.md)). Do it once, after the `common/` + `worlds/` move of [data-dir-migration.md](data-dir-migration.md). There is no compatibility path: the server rejects the old shapes with warnings.

Paths are relative to DATA_DIR. Do the steps in order: later ones refer to the ids defined by earlier ones.

## Before you start

- [ ] Stop the dev server (`pnpm dev`) and back up DATA_DIR.
- [ ] Update to a version that ships the NPC shape cut-over. Warnings on `/api/npcs` before step 4 are expected.
- [ ] Keep the books at hand: steps 1 and 2 are checked against them, not against the app.

## 1. Skills: `common/skills.json`

Format: [skills.md](skills.md).

- [ ] Write `common/skills.json` as `{ "$schema", "entries" }` with only your Custom Skills (Official ones ship with the app, ADR 0005). Each has an `id` (lowercase slug), a `name`, its `characteristic` and a `description`.
- [ ] Check each name and characteristic against the book (both languages). Add the skills of any other book you use.
- [ ] Check: start `pnpm dev`; the warnings banner has no `common/skills.json` entry (no `duplicateSkillId`, no field warning) and `GET /api/skills` lists every skill.

## 2. Talents: `common/talents.json`

Format: [talents.md](talents.md).

- [ ] Merge the talent files of the old `talents` folder, `custom/` included, into one `common/talents.json` as `{ "$schema", "entries": [...] }`, then delete the folder.
- [ ] Turn each `name` and `description` into a French string, or `{ "fr", "en" }` with at least one.
- [ ] Keep only your Custom talents (Official ones ship with the app, ADR 0005).
- [ ] Add the adversary-only talents your NPCs use to the common list if no Official talent covers them, as NPCs refer to talents by id only.
- [ ] Check the files: `pnpm validate:data "<DATA_DIR>/common/talents.json"` passes.
- [ ] Check ids: they are unique in the file, and each `ranked` matches the book.

## 3. Rule files and music files

Rule files keep loading as plain strings, so nothing breaks if you skip the English for now.

- [ ] In `common/rules/states.json` and `qualities.json`, add `$schema` (see [rules-and-markup.md](rules-and-markup.md)) and, where you want it, an English text as `{ "fr", "en" }`.
- [ ] Check that every quality id your weapons will use exists in `qualities.json`; NPC quality ids refer to it (step 4).
- [ ] Convert `common/music.json` and each `worlds/<world>/music.json` from a top-level array to `{ "$schema", "entries": [...] }` ([music.md](music.md)).
- [ ] Check: start `pnpm dev`; no `common/rules/*` or `music.json` warning in the banner, the Rules drawer shows the entries, and the music bar lists the tracks of Common and of each World.

## 4. NPC files: `worlds/<world>/npcs/*.json`

Format: [rules-and-markup.md](rules-and-markup.md) and `schemas/npc.schema.json`. Convert every NPC file, with an agent (`rpg-create-npc` knows the new shape); review its diff.

- [ ] `skills`: `[{ "id", "rank" }]` in file order, with a Skill id from step 1. No `rank` means a minion group skill.
- [ ] Weapons: `skill` is a Skill id, `range` is one of `engaged`, `short`, `medium`, `long`, `extreme`, and `qualities` is `[{ "id", "rating" }]` with ids from step 3 (`rating` is optional).
- [ ] `talents`: `[{ "id", "rank", "note" }]` with ids from step 2. Give `rank` to a ranked talent and not to an unranked one.
- [ ] Free text (`name`, ability `name` and `description`, weapon `name`, each `equipment` item, `notes`): the `[[...]]` markup stays; add English as `{ "fr", "en" }` only where you want it.
- [ ] Check: `pnpm validate:data "<DATA_DIR>/worlds/<world>/npcs"` passes: no schema error, unknown Skill, talent or quality id, or wrong talent rank (the warnings `/api/npcs` returns).

## 5. Definition of done

- [ ] `pnpm validate:data` passes: no warning anywhere in DATA_DIR.
- [ ] `pnpm validate:translations` passes (`--json` for a machine-readable report). Fix each missing translation it lists, or accept it knowingly: a French-only text falls back to French with no badge.
- [ ] Start `pnpm dev`: the warnings banner is empty, every NPC card and Combat show Skill names, translated ranges and talent references, and the Translations overlay lists only the gaps you accept.
