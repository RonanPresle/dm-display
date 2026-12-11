# Shared Rules & NPC Markup

Shared game rules live in **Common**, in `<DATA_DIR>/common/rules/` (kept out of git). They power both the slide-over **Rules** reference drawer and inline hover/pin popups on NPC stat blocks.

## Folder layout

```text
<DATA_DIR>/
  common/
    rules/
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
