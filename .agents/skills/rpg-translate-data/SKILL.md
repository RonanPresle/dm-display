---
name: rpg-translate-data
description: Add missing English Translations to existing dm-display data files (NPCs, talents, rules, Skills, Illustration titles) from the `pnpm validate:translations --json` coverage report, file by file, until the report and `validate:*` are clean. Use when translating game data, filling Translation gaps, or working the coverage report.
---

# RPG Translate Data

Work the Translation coverage report of `DATA_DIR`: add English to every French free-text field it lists, file by file, following `.agents/skills/data-writing-rules.md`, until the report is complete and every `validate:*` script passes. Talk to the user in French unless they ask otherwise. The report covers `npcs`, `talents`, `rules`, `skills` and `illustrations`.

## 1. Resolve `DATA_DIR`

Resolve `DATA_DIR` as `.agents/skills/data-writing-rules.md` says.

## 2. Start valid

Run the Translation coverage report (`.agents/skills/data-writing-rules.md`), then every **validator run** below, warnings or not; step 5 repeats them all. They find the invalid entries the report's stderr counts:

- `pnpm validate:illustrations` lists every catalog warning (exit `1` while any remains).
- `pnpm validate:npc <path>` for each file in `<DATA_DIR>/worlds/*/npcs/`, and `pnpm validate:talent <path>` for each file in `<DATA_DIR>/common/talents/` and `custom/`.
- `common/skills.json` and `common/rules/*.json` have no script. Check each against its JSON Schema (`schemas/skills.schema.json`, `schemas/rules.schema.json`, `schemas/critical-injuries.schema.json`), then for what no schema sees: two Skills with the same `id` in `skills.json`, and a visible file (no leading `.`) in `common/rules/` other than `states.json`, `qualities.json` and `critical-injuries.json` (names compared case-insensitively, so `States.json` beside `states.json` is a duplicate).

Show the user each warning and the fix you propose; apply it once they confirm. The user may keep a warning, and one you cannot trace after these checks goes to the user too: write down how many warnings are kept, since step 5 expects exactly that count.

## 3. Read the report

A report with one missing field:

```json
{
  "complete": false,
  "coverage": [{ "resource": "npcs", "translated": 1, "total": 10 }],
  "missing": [
    {
      "resource": "npcs",
      "file": "worlds/eldoria/npcs/city-guard.json",
      "name": "Garde de la ville",
      "fields": [{ "path": "abilities.0.name", "fr": "Vigilance" }]
    }
  ]
}
```

Each field's `path` locates it in the item's `file`:

- **NPC**: from the file's root object (`name`, `abilities.0.description`, `weapons.1.name`, `equipment.0`, `notes`, `talents.2.note`).
- **Talent, state, quality, Skill, Illustration**: `<id>.<field>`, the entry of `entries` with that `id` (`shield-ward.description`, `stealth.name`, `market-square.title`).
- **Critical injury**: `<min>-<max>.<field>`, or `<min>+.<field>` for the open-ended last row: the entry of `entries` with those `min` and `max`.

Show the user the `coverage` totals and the list of files, and ask whether to translate everything or only some files or resources.

## 4. Translate file by file

For each file in the report:

1. Read the whole file: the other fields give the context a field needs (an ability's name next to its description, a talent's name in its description).
2. For each listed field, replace the plain string with `{ "fr": "<the French as written>", "en": "<English>" }`, or add `en` beside an existing `fr`. Follow the data-writing rules for names, game wording, References and numbers. The French stays byte for byte.
3. A plain string that is not French (English left over from an older file) goes to the user: confirm the language, then write the French they give with that English.
4. Leave every other field, key order and indentation as they are; write UTF-8, 2-space indent, trailing newline.
5. Validate the file at once: `pnpm validate:npc <path>` for an NPC, `pnpm validate:talent <path>` for a talent file, `pnpm validate:illustrations` for a catalog. Fix and rerun until it exits `0`.

Ask the user about a term the data-writing rules leave open, and reuse their answer for the rest of the run.

## 5. Done

Rerun the Translation coverage report and every validator run of step 2. Done means:

- every validator run passes: each script exits `0`, and `skills.json` and `common/rules/` pass the checks of step 2;
- stderr counts no validation warnings, or exactly the number the user kept in step 2;
- the report says `"complete": true`, or every `missing` item left is in a file or resource the user excluded in step 3.

Otherwise go back to step 2 for a new warning and to step 4 for English still missing. Reply with the `coverage` totals before and after, the files changed, and, when the user kept warnings or excluded files, that the report is not complete and what is left by choice. Remind the user to click **Actualiser** (**Refresh**) in `dm-display` and switch the header to EN to see the English.
