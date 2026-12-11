# Shared Rules & NPC Markup

Shared game rules live in **Common**, in `<DATA_DIR>/common/rules/` (kept out of git). They power both the slide-over **Rules** reference drawer and inline hover/pin popups on NPC stat blocks.

## Folder layout

```text
<DATA_DIR>/
  common/
    rules/
      critical-injuries.json
      qualities.json
      states.json
      <custom-type>.json
  worlds/
    <world>/
      npcs/
        *.json
```

- `common/` and each `worlds/<world>/` also hold an `images/` folder for image files such as NPC portraits; the [README](../README.md#data-folder-layout) shows the full tree.
- Only regular, non-hidden `.json` files directly inside `<DATA_DIR>/common/rules/` are scanned (subdirectories, symlinks, and non-`.json` files are ignored).
- Each filename stem (normalized lowercase) becomes the markup `<type>` key: `qualities.json` -> `qualities`, `states.json` -> `states`.
- Add any custom rule type (for example `magic-effects.json`) without code changes; stems must match `^[a-z0-9][a-z0-9_-]*$`. The `talents` type is reserved for `<DATA_DIR>/common/talents/` (see [docs/talents.md](talents.md)).
- `critical-injuries.json` is not a rule type: it holds the critical injury table (see [below](#critical-injury-table-critical-injuriesjson)) and cannot be cited with `[[…]]`.

## Rule file JSON schema

Each `<type>.json` file must match `ruleFileSchema`:

| Field                   | Required | Rules                                                                |
| ----------------------- | -------- | -------------------------------------------------------------------- |
| `label`                 | No       | Trimmed non-empty display label; defaults to title-cased `<type>`    |
| `entries`               | Yes      | Array of rule entries (duplicate case-insensitive `id`s are invalid) |
| `entries[].id`          | Yes      | Slug `^[a-z0-9][a-z0-9_-]*$` (trimmed and normalized lowercase)      |
| `entries[].name`        | Yes      | Trimmed non-empty display name                                       |
| `entries[].description` | Yes      | Trimmed non-empty GFM Markdown description (raw HTML is escaped)     |

### Example: `common/rules/qualities.json`

```json
{
  "label": "Item Qualities",
  "entries": [
    {
      "id": "pierce",
      "name": "Pierce",
      "description": "Ignores **1 point of Soak** per rating of Pierce on a hit."
    },
    {
      "id": "vicious",
      "name": "Vicious",
      "description": "Adds **+10 per rating** to Critical Injury rolls."
    }
  ]
}
```

### Example: `common/rules/states.json`

```json
{
  "entries": [
    {
      "id": "staggered",
      "name": "Staggered",
      "description": "The character **cannot perform actions** until the end of their next turn."
    },
    {
      "id": "disoriented",
      "name": "Disoriented",
      "description": "Adds 1 Setback die to all checks until the condition ends."
    }
  ]
}
```

(`label` is omitted above, so it defaults to `"States"`.)

## Critical injury table: `critical-injuries.json`

`common/rules/critical-injuries.json` holds the d100 critical injury table (Genesys Core Rulebook p. 115) and must match `criticalInjuryTableSchema`. It is read with the rules but not served yet; Combat will use it.

| Field                   | Required | Rules                                                                                 |
| ----------------------- | -------- | ------------------------------------------------------------------------------------- |
| `entries`               | Yes      | Rows in roll order                                                                    |
| `entries[].min`         | Yes      | Integer; the first row starts at 1, each next row at the previous `max` + 1           |
| `entries[].max`         | No       | Integer not below `min`; only the last row may omit it (open-ended, shown as `151+`)  |
| `entries[].name`        | Yes      | Free text: a French string, or `{ "fr": …, "en": … }` with at least one               |
| `entries[].description` | Yes      | Free text, like `name`                                                                |
| `entries[].severity`    | No       | Difficulty to heal: `easy`, `average`, `hard` or `daunting`; omitted for death (151+) |

Any gap, overlap, misplaced open row or schema violation rejects the whole table with one `common/rules/critical-injuries.json` warning per problem; the table is then empty.

```json
{
  "entries": [
    {
      "min": 1,
      "max": 5,
      "name": { "fr": "Égratignure", "en": "Minor Nick" },
      "description": {
        "fr": "La cible subit 1 point de stress.",
        "en": "The target suffers 1 strain."
      },
      "severity": "easy"
    },
    {
      "min": 151,
      "name": "Dead",
      "description": "Complete, obliterated death."
    }
  ]
}
```

(The example skips rows 6–150, so as written it would be rejected for the gap.)

## Explicit type-linked markup syntax

Reference shared rules inside NPC JSON using double-bracket tokens:

- `[[<type>:<id>]]` — displays the resolved rule's `name` (or `<id>` if unresolved).
- `[[<type>:<id>|<display>]]` — displays custom `<display>` text verbatim (useful for rated qualities or inflected wording).

Rules:

- `<type>` and `<id>` are matched case-insensitively (`[[Qualities:Pierce|Pierce 2]]` resolves `qualities:pierce`).
- `<display>` must be non-empty when trimmed and cannot contain `[`, `]`, or `|`.
- Malformed or unmatched brackets stay untouched as plain text.
- Markup is parsed, validated, and rendered in `talents[].name`, `talents[].description`, `abilities[].name`, `abilities[].description`, `weapons[].qualities[]`, `equipment[]`, and `notes`. Use `[[talents:<id>]]` or `[[talents:<id>|<display>]]` to link shared Genesys talents (see [docs/talents.md](talents.md)).
- Hover or focus a resolved token to preview the rule; click (or press `Enter`/`Space`) to pin it open, and press `Escape`, click outside, or click the close button to dismiss.

### Example NPC JSON snippet

```json
{
  "talents": [
    {
      "name": "Shield Bash",
      "description": "Spend Advantage to inflict [[states:staggered]]."
    }
  ],
  "abilities": [
    {
      "name": "Blinding Flash",
      "description": "Targets become [[states:disoriented|Disoriented for 1 round]]."
    }
  ],
  "weapons": [
    {
      "name": "Halberd",
      "skill": "Melee (Heavy)",
      "damage": 7,
      "critical": 3,
      "range": "Engaged",
      "qualities": [
        "[[qualities:pierce|Pierce 2]]",
        "[[qualities:vicious|Vicious 1]]"
      ]
    }
  ],
  "equipment": ["Reinforced buckler ([[qualities:pierce|Pierce 1]])"],
  "notes": "Retreats if [[states:staggered]] twice."
}
```

## Warnings and Refresh

- Malformed JSON, schema violations, duplicate entry `id`s inside a file, invalid filename stems, or case-colliding rule filenames reject only that file and emit a non-blocking `common/rules/<filename>` warning in the top banner.
- Unresolved `[[type:id]]` references in a valid NPC render as plain `<display>` (or `<id>`) without brackets and emit a non-blocking `worlds/<world>/npcs/<npc>.json` warning without dropping the NPC.
- After editing `<DATA_DIR>/common/rules/*.json` or NPC files on disk, click **Refresh** in the top bar to reload rules, popups, warnings, and the **Rules** drawer immediately without restarting the server.
