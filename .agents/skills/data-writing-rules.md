# Writing game data

Rules for writing or translating a data file in `DATA_DIR` (ADR 0003, `docs/adr/0003-translation-model.md`). The file's fields, types and limits live in its JSON Schema, `schemas/<kind>.schema.json`; `pnpm validate:data` checks them, and every check the app makes (ids, References, duplicates). This file holds what no schema can check, how to find `DATA_DIR`, and how to read the Translation coverage report.

## Resolve `DATA_DIR`

1. Use the `DATA_DIR` environment variable; when it is unset or empty, read `DATA_DIR` from the repository `.env` file. The `pnpm validate:*` scripts resolve it in the same order.
2. Verify the path exists and is a readable directory. If `DATA_DIR` is unset, empty, or unreadable, stop and ask the user for the path instead of guessing.

## Files the GM screen writes too

The GM screen edits the same files, and may rewrite one at any time: read a file again just before you write it, and change only what you mean to.

- JSON is canonical: 2-space indent, LF line endings, one trailing newline. A save from the screen writes the edited entry in the schema's field order and drops its unknown keys; the other entries, the top-level keys and `$schema` stay as they were.
- **Slug**, the id of a new entry: take the French name (or title), else the English one; decompose it (NFD) and strip the accents; lowercase; `œ` → `oe`, `æ` → `ae`; turn each run outside `[a-z0-9]` into one `-`; trim the dashes; cut at 60 characters and trim again. When nothing is left, use the type: `talent`, `skill`, `state`, `quality`, `illustration` or `npc`. An NPC's slug is its file name, less `.json`.
- A slug is taken by a live entry, a deleted one (below) or an Official one of the same type; a taken slug gets `-2`, `-3`…
- **An id never changes**, NPC file names included, even when the name does: other files cite it. The one exception: the screen moves an NPC to another World by creating it there, under the slug of its current name, and deleting the old file.
- **A deleted id stays taken.** The screen moves a deleted NPC file or catalog entry (talent, Skill, state, quality, Illustration) to the same path under `<DATA_DIR>/.trash/`, such as `.trash/worlds/<world>/npcs/`. Never give an id found there to a new entry, and leave `.trash/` as it is. Music tracks have no stored id: a removed one is not kept.
- A folder written before the GM screen could edit it (talents still in `common/talents/`, JSON not canonical) is converted by `pnpm format:data`, run with the server stopped.

## Vocabulary by id

- **Skills**, talents and qualities are written by id: Skill ids from the Official Skills of the app (`GET /api/skills`) or the Custom ones of `<DATA_DIR>/common/skills.json`, talent ids from the Official talents of the app (`GET /api/talents`) or the Custom ones of `<DATA_DIR>/common/talents.json`, quality ids from the Official qualities of the app (`GET /api/rules`) or the Custom ones of `<DATA_DIR>/common/rules/qualities.json`. Every id comes from those files. When the one you need is missing, ask the user, or offer to add the Skill, talent or quality first.
- Characteristics, ranges, difficulties, adversary types and talent activations are the enum values of the schema (`brawn`, `engaged`, `nemesis`, `active-maneuver`…). The app labels them in each **Language**, so the data holds the value alone.
- Free text cites a rule or talent with a **Reference**, `[[type:id]]` or `[[type:id|display]]`, when the id exists, and plain words otherwise.
- These fields are read as GFM Markdown (raw HTML is escaped, so write none): Rule and talent `description`, and an NPC's `abilities[].description`, `talents[].note` and `notes`. Names and `equipment[]` items are plain text. In a table row, write a Reference's pipe as `\|` (`[[states:stun\|Stunned]]`).

## Free text: plain string or `{ fr, en }`

- French is the **Source language**: write French in every free-text field.
- Store a text as the screen does: a plain string when English is empty, `{ "fr": "…", "en": "…" }` when both are filled, `{ "en": "…" }` when only English exists. Omit an optional field with neither; never write an empty string.
- Translate field by field, each one complete on its own: the app shows the English field next to other fields that may still fall back to French.
- A field whose English is the same as its French (a bare proper name) is still written `{ "fr": "Eldoria", "en": "Eldoria" }`: a plain string counts as a missing **Translation**.
- Scenario Markdown (`scenario.md`) is shown as written, in one language: it is never translated.

## Names

- A person's name stays as written in both languages. Titles and epithets around it are translated: `Capitaine Elsa Vorn` → `Captain Elsa Vorn`, `Bram le Borgne` → `Bram the One-Eyed`.
- Places and factions are translated when the name means something to a French reader (`La Forge Noire` → `The Black Forge`, `la Garde du Port` → `the Harbour Guard`) and kept when it is a proper name (`Eldoria`, `Kharzul`).

## Game wording

Game terms use the official Genesys wording of each language, the words the screen already shows:

1. **Custom Skill** names and descriptions in `<DATA_DIR>/common/skills.json`: the French text of each entry's `name` and `description` and its `en` value, whatever the shape. A text that is a plain string has no English yet. Official Skills live in the code, never write them in DATA_DIR.
2. The interface catalog, `web/src/i18n/catalog.ts`: the `fr` and `en` objects label characteristics, ranges, difficulties, adversary types and activations (`Vigueur` → `Brawn`, `Sbire` → `Minion`).
3. A term found in neither: the Genesys Core Rulebook wording in that language. Ask the user when unsure, and reuse their answer for the rest of the file.

## References and numbers

- Inside `[[type:id|display]]`, only `display` is translated; `type` and `id` stay as written. `[[type:id]]` stays whole.
- Markdown structure stays the same in both languages: emphasis, lists, line breaks, links.
- Numbers, ranks, ratings and dice counts are copied as written.

## Translation coverage report

Run from the repository root:

```sh
pnpm validate:translations --json
```

- The JSON report is the last line of stdout (pnpm echoes the command first). Its `missing` array lists every item with French and no English; each item's `file` is relative to `DATA_DIR` (`worlds/<world>/npcs/<slug>.json`, `common/talents.json`) and its `fields` list the field paths without English.
- The script exits `0` whenever `DATA_DIR` is usable, missing English or not: read the report, never the exit code.
- A stderr line counting validation warnings means some entries failed validation and are left out of the report: their missing English is hidden until they are fixed.
