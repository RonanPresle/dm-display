# Skills

**Skills** are the game's skill list. The **Official** Skills ship with the app (ADR 0005, `shared/src/official/skills/`), in French and English, each naming its book in `source`. The **Custom** Skills are the game master's own, read from `<DATA_DIR>/common/skills.json`. `GET /api/skills` serves the Official Skills first, then the Custom ones. Only **Common** holds Custom Skills: a World adds none. NPC files refer to Skills by id (`skills[].id` and a weapon's `skill`), and sheets show their names.

- Skills are Rules: `[[skills:<id>]]` cites one in rule, talent, NPC and Scenario text and opens its popover (name, characteristic, book, description). The Rules drawer has a Skills chip, searched in both Languages; NPC sheets show each Skill as a Reference. An unknown id is an `unknownRule` warning.
- A missing `skills.json` is valid: no Custom Skills, no warning.
- Only a regular file is read (a folder emits a warning).
- Never write an Official Skill in `skills.json`: it is dropped with a warning.

## JSON schema

The file is an object with an optional `$schema` and an `entries` array, described by the generated `schemas/skills.schema.json` (see the [README](../README.md#json-schemas-of-data-files)); the app ignores `$schema`.

| Field            | Required | Rules                                                                                    |
| ---------------- | -------- | ---------------------------------------------------------------------------------------- |
| `id`             | Yes      | Lowercase slug, unique in the file and not an Official Skill id                          |
| `name`           | Yes      | Free text: a French string, or `{ "fr": ..., "en": ... }` with at least one              |
| `characteristic` | Yes      | `brawn`, `agility`, `intellect`, `cunning`, `willpower` or `presence`; the app labels it |
| `description`    | No       | Free text, same shape as `name`; a Skill without one shows no description                |
| `source`         | No       | An Official book id; leave it out on a Custom Skill                                      |

```json
{
  "$schema": "../../dm-display/schemas/skills.schema.json",
  "entries": [
    {
      "id": "knowledge-limbes",
      "name": { "fr": "Connaissance (Limbes)", "en": "Knowledge (Limbo)" },
      "characteristic": "intellect",
      "description": {
        "fr": "Les secrets des Limbes.",
        "en": "The secrets of Limbo."
      }
    }
  ]
}
```

## Warnings

- An invalid Skill is dropped with a warning on its field (`entries.<i>.<field>`); the others load.
- A Skill whose id is an Official Skill's, or already used in the file, is dropped with a `duplicateSkillId` warning; the first one is kept.
- A Skill whose description holds a `[[type:id]]` reference that does not resolve gets an `unknownRule`, `unknownTalent` or `unknownRuleType` warning.
- An NPC citing an id that is neither Official nor Custom gets an `unknownSkillId` warning on `/api/npcs`, and its sheet shows the raw id.
- Custom Skill names and descriptions (when there is one) without English appear in `pnpm validate:translations` and the Translations drawer. Official Skills are complete by test.
