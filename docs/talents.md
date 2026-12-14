# Genesys Talents & Bilingual Markup

Shared Genesys talents live in **Common**, in `<DATA_DIR>/common/talents/` (kept out of git). They power the global **Talents** tab (in the screen Language) and `[[talents:<id>]]` hover/pin popovers on NPC stat blocks.

## Folder layout

```text
<DATA_DIR>/
  common/
    talents/
      core.json
      terrinoth.json
      custom/
        homebrew.json
    rules/
      critical-injuries.json
      qualities.json
      states.json
  worlds/
    <world>/
      npcs/
        *.json
```

- `common/` and each `worlds/<world>/` also hold an `images/` folder for image files such as NPC portraits; the [README](../README.md#data-folder-layout) shows the full tree.
- `<DATA_DIR>/common/talents/*.json` files load as official talents (`isCustom: false`).
- `<DATA_DIR>/common/talents/custom/*.json` files (case-insensitive `custom/` subfolder) load into the same list as custom talents (`isCustom: true`, shown with a `Custom` badge and filterable by **Origin**).
- Only regular, non-hidden `.json` files directly inside `talents/` and `talents/custom/` are scanned; symlinks, non-`.json` files, and any other subfolders under `talents/` are ignored.
- Missing `talents/` or `talents/custom/` folders are valid and produce no warnings.
- `[[talents:<id>]]` always resolves to `<DATA_DIR>/common/talents/`; a `common/rules/talents.json` is ignored with an "unknown rules file" warning.

## Talent file JSON schema

Each `.json` file is an object `{ "$schema", "entries" }` matching `talentFileSchema`: `entries` is the list of talents and `$schema` (optional) points the editor at `schemas/talents.schema.json`, as a path relative to the file. A file that is a top-level array, the old shape, is not loaded: it gives a warning. A bad entry costs only itself. Do **not** add `isCustom` in JSON files—the server derives it from the folder.

| Field         | Required | Rules                                                                                                            |
| ------------- | -------- | ---------------------------------------------------------------------------------------------------------------- |
| `id`          | Yes      | Slug `^[a-z0-9][a-z0-9_-]*$` (trimmed, normalized lowercase; unique across all files)                            |
| `tier`        | Yes      | Integer `1`–`5`                                                                                                  |
| `activation`  | Yes      | `"passive"`, `"active-action"`, `"active-maneuver"`, `"active-incidental"`, or `"active-incidental-out-of-turn"` |
| `ranked`      | Yes      | Boolean (`true` or `false`)                                                                                      |
| `source`      | No       | Trimmed non-empty book/setting label (e.g., `"Core Rulebook"`)                                                   |
| `name`        | Yes      | Free text: a French string, or `{ "fr": string, "en": string }` with at least one (trimmed, non-empty)           |
| `description` | Yes      | Free text, like `name`; safe GFM Markdown (raw HTML is escaped)                                                  |

Each text field is translated on its own (ADR 0003): a plain string is French, the **Source language**. Talents follow the screen Language (the header **FR / EN** switch, shortcut `L`). A text missing in that Language shows its French (or, when only English exists, its English) with a "FR seul" / "EN only" badge.

### Example: `common/talents/core.json` (synthetic)

```json
{
  "$schema": "../../../dm-display/schemas/talents.schema.json",
  "entries": [
    {
      "id": "iron-stance",
      "tier": 1,
      "activation": "passive",
      "ranked": true,
      "source": "Synthetic Core",
      "name": { "fr": "Posture de fer", "en": "Iron Stance" },
      "description": {
        "fr": "Ajoute **+1 Encaissement** et résiste à [[states:staggered]].",
        "en": "Adds **+1 Soak** and resists [[states:staggered]]."
      }
    },
    {
      "id": "quick-step",
      "tier": 2,
      "activation": "active-maneuver",
      "ranked": false,
      "name": { "en": "Quick Step" },
      "description": {
        "en": "Move one range band even while [[states:disoriented]]."
      }
    }
  ]
}
```

### Example: `common/talents/custom/homebrew.json` (synthetic)

```json
{
  "$schema": "../../../../dm-display/schemas/talents.schema.json",
  "entries": [
    {
      "id": "shield-ward",
      "tier": 2,
      "activation": "active-incidental-out-of-turn",
      "ranked": false,
      "source": "Campaign Homebrew",
      "name": "Égide de garde",
      "description": "Subit **1 stress** pour réduire les dégâts d'une attaque de mêlée de 2."
    }
  ]
}
```

## Cross-linking with markup

- **Rules & talents inside talent descriptions**: embed `[[<type>:<id>]]` or `[[<type>:<id>|<display>]]` inside `description` (both languages are checked) (see [docs/rules-and-markup.md](rules-and-markup.md)). Tokens render as interactive hover/pin popups on the **Talents** tab and inside NPC talent popovers.
- **Talents inside NPC JSON**: an NPC lists its talents by id, `{ id, rank?, note? }` (see [docs/rules-and-markup.md](rules-and-markup.md#npc-fields-that-refer-by-id)). Talents that only adversaries have, such as Adversary, belong to this common list too. `[[talents:<id>]]` or `[[talents:<id>|<display>]]` still works inside free text (`abilities`, `equipment`, `notes`, a talent `note`):

```json
{
  "talents": [{ "id": "iron-stance", "rank": 2 }],
  "abilities": [
    {
      "name": "Garde",
      "description": "Combines with [[talents:shield-ward]]."
    }
  ]
}
```

Hover, focus, or click a resolved talent token on an NPC card or Combat quick stats to open its popover with Tier, Activation, Ranked, Source, optional `Custom` badge, in the screen Language.

## Validation, warnings, and Refresh

- **Per-entry isolation**: invalid JSON, an old top-level array (`talentFileIsArray`) or a root that is not `{ "entries": [...] }` (a schema warning) rejects only that file; individual entry schema violations skip only the bad entry and emit a non-blocking `common/talents/<file>` (or `common/talents/custom/<file>`) warning.
- **Duplicate IDs**: official `talents/*.json` files are scanned before `talents/custom/*.json` (alphabetically). The first entry wins and later case-insensitive duplicates emit a non-blocking warning (custom talents never override official IDs).
- **Broken links**: unresolved `[[talents:<id>]]` tokens in NPC free text, an unknown talent `id` in an NPC (`unknownTalentId`) and unresolved `[[type:id]]` tokens inside talent descriptions render as plain text without brackets and emit non-blocking warnings.
- **CLI check**: validate any talent file (schema + intra/cross-file duplicate IDs) locally with `pnpm validate:talent <path>`.
- **Endpoint**: `GET /api/talents` serves `{ talents, warnings }`; it reads `common/rules/` to check the references in talent descriptions, and each warning names the citing file.
- **Failure**: if `GET /api/talents` fails, the Combat, PNJ and Talents Pages show the error; other Pages keep working.
- **Reload**: click **Refresh** in the top bar after editing files in `<DATA_DIR>/common/talents/` to reload immediately without restarting the server.
