# Genesys Talents & Bilingual Markup

The **Official** talents ship with the app (ADR 0005), in the books' own wording, in French and English; each names its book (the Core Rulebook, the other Genesys books, or the fan compilation Genesys Talents Expanded). The **Custom** talents are the ones you add, in **Common**, in `<DATA_DIR>/common/talents/` (kept out of git). Both power the global **Talents** tab (in the screen Language) and `[[talents:<id>]]` hover/pin popovers on NPC stat blocks.

## Folder layout

```text
<DATA_DIR>/
  common/
    talents/
      homebrew.json
      my-world.json
    rules/
      qualities.json
      states.json
  worlds/
    <world>/
      npcs/
        *.json
```

- `common/` and each `worlds/<world>/` also hold an `images/` folder for image files such as NPC portraits; the [README](../README.md#data-folder-layout) shows the full tree.
- Every `<DATA_DIR>/common/talents/*.json` file holds Custom talents (`isCustom: true`, shown with a `Custom` badge and filterable by **Origin**). The Official talents (`isCustom: false`) come from the code and need no file.
- `GET /api/talents` returns the Official talents, then the Custom ones, sorted by tier and id.
- Only regular, non-hidden `.json` files directly inside `talents/` are scanned; symlinks, non-`.json` files, and every subfolder (a leftover `talents/custom/` included) are ignored.
- A missing `talents/` folder is valid and produces no warnings.
- A Custom talent reusing an Official id is dropped with a `duplicateTalentId` warning: you can't replace an Official talent.
- `[[talents:<id>]]` always resolves to `<DATA_DIR>/common/talents/`; a `common/rules/talents.json` is ignored with an "unknown rules file" warning.

## Talent file JSON schema

Each `.json` file is an object `{ "$schema", "entries" }` matching `talentFileSchema`: `entries` is the list of talents and `$schema` (optional) points the editor at `schemas/talents.schema.json`, as a path relative to the file. A file that is a top-level array, the old shape, is not loaded: it gives a warning. A bad entry costs only itself. Do **not** add `isCustom` in JSON files—the server sets it for every file in `talents/`.

| Field         | Required | Rules                                                                                                            |
| ------------- | -------- | ---------------------------------------------------------------------------------------------------------------- |
| `id`          | Yes      | Slug `^[a-z0-9][a-z0-9_-]*$` (trimmed, normalized lowercase; unique across all files)                            |
| `tier`        | Yes      | Integer `1`–`5`                                                                                                  |
| `activation`  | Yes      | `"passive"`, `"active-action"`, `"active-maneuver"`, `"active-incidental"`, or `"active-incidental-out-of-turn"` |
| `ranked`      | Yes      | Boolean (`true` or `false`)                                                                                      |
| `source`      | No       | Trimmed non-empty label (e.g., `"Campaign Homebrew"`)                                                            |
| `name`        | Yes      | Free text: a French string, or `{ "fr": string, "en": string }` with at least one (trimmed, non-empty)           |
| `description` | Yes      | Free text, like `name`; safe GFM Markdown (raw HTML is escaped)                                                  |

Each text field is translated on its own (ADR 0003): a plain string is French, the **Source language**. Talents follow the screen Language (the header **FR / EN** switch, shortcut `L`). A text missing in that Language shows its French (or, when only English exists, its English) with a "FR seul" / "EN only" badge.

### Example: `common/talents/homebrew.json` (synthetic)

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

### Example: `common/talents/my-world.json` (synthetic)

```json
{
  "$schema": "../../../dm-display/schemas/talents.schema.json",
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

- **Per-entry isolation**: invalid JSON, an old top-level array (`catalogFileIsArray`) or a root that is not `{ "entries": [...] }` (a schema warning) rejects only that file; individual entry schema violations skip only the bad entry and emit a non-blocking `common/talents/<file>` warning.
- **Duplicate IDs**: a Custom talent with an Official id is dropped; files are scanned alphabetically, the first entry wins and later case-insensitive duplicates are dropped. Each dropped talent emits a non-blocking `duplicateTalentId` warning naming its file and its `entries.<i>.id` field (Custom talents never override Official ones).
- **Broken links**: unresolved `[[talents:<id>]]` tokens in NPC free text, an unknown talent `id` in an NPC (`unknownTalentId`) and unresolved `[[type:id]]` tokens inside talent descriptions render as plain text without brackets and emit non-blocking warnings.
- **CLI check**: `pnpm validate:talent <path>` (an alias of `pnpm validate:data`) prints the warnings above for that file, as `GET /api/talents` returns them, and exits `1` while any remains.
- **Endpoint**: `GET /api/talents` serves `{ talents, warnings }`; it reads `common/rules/` to check the references in talent descriptions, and each warning names the citing file.
- **Failure**: if `GET /api/talents` fails, the Combat, PNJ and Talents Pages show the error; other Pages keep working.
- **Reload**: click **Refresh** in the top bar after editing files in `<DATA_DIR>/common/talents/` to reload immediately without restarting the server.
