# Game data carries its own translations, field by field, and game vocabulary is a list of Terms

The **GM screen** is shown in French or English, and its game data (NPCs, talents, rules, **Illustrations**) comes from hand-written files in DATA_DIR, not from the code. Text is split into three kinds, each translated in one place: interface text in a typed catalog in the code; the game's fixed vocabulary (skills, characteristics, ranges, weapon qualities, adversary types, activations) as **Terms** in a data file, which game data refers to by id; and free text (names, descriptions, abilities, notes, captions), where each field holds either a plain string in the **Source language** (French) or `{ "fr": ..., "en": ... }`. The app shows the chosen **Language** when present and falls back to the **Source language**, marking fallback text with its own `lang`. Missing **Translations** are a coverage report, apart from validation warnings; an unknown **Term** id is a validation warning. Talents and rules move to this same format, so the app has one model.

## Considered options

- **One block per language per object** (as talents had: `fr: {...}`, `en: {...}`): fine for two fields, but on an NPC the stats and the order of abilities and weapons are shared by both languages, so whole parallel blocks repeat structure and drift.
- **Separate translation files** (`goblin.en.json`, a `translations/en/` tree, gettext or XLIFF): suited to professional translators; for one author editing JSON, it splits every object in two and the halves drift.
- **Matching vocabulary by its French word** (as the canvas's `TERM_EN` table does): breaks on any typo; ids are checkable.
- **Detecting stale translations** (storing a fingerprint of the translated source text): standard in large systems, too heavy for hand-edited files. Out of scope.
- **Scenarios are not translated**: a scenario is long prose written in one language; its page is translated, its Markdown is shown as written.

## Consequences

- NPC files change: a skill, range or quality becomes a **Term** id (`"skill": "melee"`), and an NPC's talents refer to the talent list instead of repeating name and description.
- Agents write and translate the data files: the zod schemas are exported as JSON Schema referenced by each file's `$schema`, and `validate:*` plus a `--json` translation report are their definition of done. One shared reference file in `.agents/skills/` holds only the judgement rules (Terms by id, plain string or `{ fr, en }`, people's names kept, places and factions translated only when meaningful, official Genesys wording from the **Terms**, untouched markup). The `rpg-create-*` skills keep creating one file by interview, point to that reference and to the JSON Schema instead of listing fields, and offer to add English; a new `rpg-translate-data` skill works the coverage report on existing files.
- Every new interface text exists in French and English; this is a coding-standards rule from the story that creates the catalog.
