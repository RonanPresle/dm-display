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
- [ ] Move `rules/` to `common/rules/`. Keep only your Custom `states.json` and `qualities.json` there (any other file, `critical-injuries.json` included, is ignored with a warning: the critical injury table is Official, ADR 0005); a `label` field is ignored.
- [ ] Merge the entries of every file of `talents/`, its `custom/` subfolder included, into one `common/talents.json`, as `{ "$schema", "entries": [...] }`. Keep only your Custom talents there: Official talents ship with the app (ADR 0005) and a Custom one reusing an Official id is dropped with a warning. Then delete `talents/`.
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
- [ ] `pnpm validate:data` passes: no warning on any NPC (portraits included), Custom talent or other file of DATA_DIR.
- [ ] The talent catalog, rules, music and NPC files follow the new data formats:
      see [data-formats-migration.md](data-formats-migration.md).
- [ ] Start `pnpm dev`: every World is listed, NPC portraits show, the warnings
      banner has no new entries, and the music bar lists the Common tracks.

## Custom-only content (ADR 0005)

Official content ships with the app: the Official Skills, talents, states, qualities and the critical injury table are no longer read from DATA_DIR. A DATA_DIR written before that holds copies of them. Remove those copies once, by hand, after the layout move above. Do it on the real DATA_DIR only after the backup.

### Remove the Official copies

- [ ] `common/skills.json`: delete every entry whose `id` is an Official Skill (see `shared/src/official/skills/`). Keep the Custom ones, such as `knowledge-limbes`.
- [ ] `common/talents.json`: delete every entry whose `id` is an Official talent. Keep the homebrew talents.
- [ ] A `talents` folder left in `common/` is no longer read, and gives no warning. With the server stopped, run `pnpm format:data`: it merges its `*.json` files into `common/talents.json`, moves them to `.trash/common/talents/` and rewrites every JSON file of DATA_DIR in canonical form. Files in its subfolders were never read: they stay where they are and are reported. It also reports and leaves a file that fails its schema, or whose talent id is already taken by a different text: fix it and run the command again.
- [ ] `common/rules/states.json` and `qualities.json`: delete the Official entries (the states `staggered`, `immobilized`, `disoriented` and the Core Rulebook qualities). Keep the Custom ones. Delete a file that is left with no entry.
- [ ] Delete `common/rules/critical-injuries.json`: the table is Official only.
- [ ] Before deleting an entry, compare its hand-written text with the Official one. If you changed the wording on purpose, make it a Custom entry with a new id and point the NPCs at it.

### List what is left to delete

Each leftover shows up as a warning. Start the server on the DATA_DIR and list them:

```bash
DATA_DIR="<DATA_DIR>" PORT=3999 pnpm --filter @dm-display/server start &
for r in skills talents rules; do
  curl -s localhost:3999/api/$r |
    jq -r '.warnings[] | select(.code | test("^duplicate(Skill|Talent|Rule)Id$|^unknownRulesFile$")) | "\(.code)\t\(.path)\t\(.params)"'
done
kill %1
```

| Warning             | Meaning                                                                                                               | Fix              |
| ------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `duplicateSkillId`  | `skills.json` has an Official Skill id                                                                                | delete the entry |
| `duplicateTalentId` | a talent (its `field`) has an Official id, or an id already used earlier in the file                                  | delete the entry |
| `duplicateRuleId`   | `states.json` or `qualities.json` has an Official id, or an id already used earlier in the file                       | delete the entry |
| `unknownRulesFile`  | a file other than `states.json` and `qualities.json` is in `common/rules/` (`critical-injuries.json`, `talents.json`) | delete the file  |

A duplicate is only a warning: the Official entry wins and the copy is dropped, so nothing breaks while you migrate. The warnings banner of the GM screen shows the same list.

### Check

- [ ] The command above prints nothing.
- [ ] `common/` holds no `talents` folder.
- [ ] The GM screen shows no duplicate or unknown-file warning; the Rules drawer and the talent list still show the Official entries, plus your Custom ones.
