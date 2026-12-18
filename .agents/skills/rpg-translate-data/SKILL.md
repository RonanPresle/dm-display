---
name: rpg-translate-data
description: Add missing English Translations to existing dm-display data files (NPCs, talents, rules, Skills, Illustration titles) from the `pnpm validate:translations --json` coverage report, file by file, until the report and `validate:*` are clean. Use when translating game data, filling Translation gaps, or working the coverage report.
---

# RPG Translate Data

Work the Translation coverage report of `DATA_DIR`: add English to every French free-text field it lists, file by file, following `.agents/skills/data-writing-reference.md`, until the report is complete and every `validate:*` script passes. Talk to the user in French unless they ask otherwise. The report covers `npcs`, `talents`, `rules`, `skills` and `illustrations`; scenario Markdown is never translated.

## 1. Resolve `DATA_DIR`

1. Read `DATA_DIR` from the repository `.env` file first; fall back to the `DATA_DIR` environment variable.
2. Verify the path exists and is a readable directory. If `DATA_DIR` is unset, empty, or unreadable, stop and ask the user for the path instead of guessing.

## 2. Start valid

The report leaves out invalid entries, so a broken file hides its missing Translations. Run, from the repository root:

```sh
pnpm validate:translations --json
```

A stderr line `N validation warning(s)` means some entries are invalid. Find them before translating:

- `pnpm validate:illustrations` lists every catalog warning (exit `1` while any remains).
- `pnpm validate:npc <path>` for each file in `<DATA_DIR>/worlds/*/npcs/`, and `pnpm validate:talent <path>` for each file in `<DATA_DIR>/common/talents/` and `custom/`.
- `common/skills.json` and `common/rules/*.json` have no script: check them against `schemas/skills.schema.json`, `schemas/rules.schema.json` and `schemas/critical-injuries.schema.json`.

Show the user each warning and the fix you propose; apply it once they confirm. A warning the user chooses to keep stays in the final reply.

## 3. Read the report

The JSON report is the last line of stdout (pnpm echoes the command first):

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

`file` is relative to `DATA_DIR`. `path` locates the field in that file:

- **NPC**: from the file's root object (`name`, `abilities.0.description`, `weapons.1.name`, `equipment.0`, `notes`, `talents.2.note`).
- **Talent, state, quality, Skill, Illustration**: `<id>.<field>`, the entry of `entries` with that `id` (`shield-ward.description`, `stealth.name`, `market-square.title`).
- **Critical injury**: `<min>-<max>.<field>`, or `<min>+.<field>` for the open-ended last row: the entry of `entries` with those `min` and `max`.

Show the user the `coverage` totals and the list of files, and ask whether to translate everything or only some files or resources.

## 4. Translate file by file

For each file in the report:

1. Read the whole file: the other fields give the context a field needs (an ability's name next to its description, a talent's name in its description).
2. For each listed field, replace the plain string with `{ "fr": "<the French as written>", "en": "<English>" }`, or add `en` beside an existing `fr`. Follow the reference for names, game wording, `[[type:id|display]]` markup and numbers. The French stays byte for byte.
3. A plain string that is not French (English left over from an older file) goes to the user: confirm the language, then write the French they give with that English.
4. Leave every other field, key order and indentation as they are; write UTF-8, 2-space indent, trailing newline.
5. Validate the file at once: `pnpm validate:npc <path>` for an NPC, `pnpm validate:talent <path>` for a talent file, `pnpm validate:illustrations` for a catalog. Fix and rerun until it exits `0`.

Ask the user about a term the reference leaves open, and reuse their answer for the rest of the run.

## 5. Done

Rerun `pnpm validate:translations --json` and the validators of step 2. Done means:

- the report says `"complete": true` and stderr has no `validation warning(s)` line, or every `missing` entry left is in a file or resource the user excluded in step 3;
- every `pnpm validate:npc`, `pnpm validate:talent` and `pnpm validate:illustrations` run on a translated file exits `0`.

Otherwise go back to step 4 for what is left. Reply with the `coverage` totals before and after, the files changed, anything left untranslated by choice, and a reminder to click **Actualiser** (**Refresh**) in `dm-display` and switch the header to EN to see the English.
