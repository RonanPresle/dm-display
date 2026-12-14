# Skills (`common/skills.json`)

**Skills** are the game's skill list, read from `<DATA_DIR>/common/skills.json` and served by `GET /api/skills` (ADR 0003). Only **Common** holds Skills: a World adds none. NPC files refer to them by id (`skills[].id` and a weapon's `skill`), and sheets show their names.

- A missing `skills.json` is valid: no Skills, no warning.
- Only a regular file is read (a folder emits a warning).

## JSON schema

The file is an object with an optional `$schema` and an `entries` array, described by the generated `schemas/skills.schema.json` (see the [README](../README.md#json-schemas-of-data-files)); the app ignores `$schema`.

| Field            | Required | Rules                                                                                    |
| ---------------- | -------- | ---------------------------------------------------------------------------------------- |
| `id`             | Yes      | Lowercase slug, unique in the file                                                       |
| `name`           | Yes      | Free text: a French string, or `{ "fr": ..., "en": ... }` with at least one              |
| `characteristic` | Yes      | `brawn`, `agility`, `intellect`, `cunning`, `willpower` or `presence`; the app labels it |

```json
{
  "$schema": "../../dm-display/schemas/skills.schema.json",
  "entries": [
    {
      "id": "athletics",
      "name": { "fr": "Athlétisme", "en": "Athletics" },
      "characteristic": "brawn"
    },
    { "id": "stealth", "name": "Discrétion", "characteristic": "agility" }
  ]
}
```

## Warnings

- An invalid Skill is dropped with a warning on its field (`entries.<i>.<field>`); the others load.
- A second Skill with an id already used is dropped with a `duplicateSkillId` warning; the first one is kept.
- An NPC citing an id that is not in this file gets an `unknownSkillId` warning on `/api/npcs`, and its sheet shows the raw id.
- Skill names without English appear in `pnpm validate:translations` and the Translations drawer.
