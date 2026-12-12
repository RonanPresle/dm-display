# Genesys Talents & Bilingual Markup

Shared Genesys talents live in **Common**, in `<DATA_DIR>/common/talents/` (kept out of git). They power the global **Talents** tab (bilingual FR/EN) and `[[talents:<id>]]` hover/pin popovers on NPC stat blocks.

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

Each `.json` file is a JSON array matching `talentFileSchema` (`z.array(talentSchema)`). Do **not** add `isCustom` in JSON files—the server derives it from the folder.

| Field        | Required | Rules                                                                                                                         |
| ------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `id`         | Yes      | Slug `^[a-z0-9][a-z0-9_-]*$` (trimmed, normalized lowercase; unique across all files)                                         |
| `tier`       | Yes      | Integer `1`–`5`                                                                                                               |
| `activation` | Yes      | `"passive"`, `"active-action"`, `"active-maneuver"`, `"active-incidental"`, or `"active-incidental-out-of-turn"`              |
| `ranked`     | Yes      | Boolean (`true` or `false`)                                                                                                   |
| `source`     | No       | Trimmed non-empty book/setting label (e.g., `"Core Rulebook"`)                                                                |
| `fr`         | *        | `{ "name": string, "description": string }` (trimmed, non-empty; description supports safe GFM Markdown; raw HTML is escaped) |
| `en`         | *        | `{ "name": string, "description": string }` (same rules as `fr`)                                                              |

\* At least one of `fr` or `en` is required. The **Talents** tab defaults to **FR** (persisted in `localStorage`) and falls back to the available language with an `EN only` / `FR only` badge when the active language is missing.

### Example: `common/talents/core.json` (synthetic)

```json
[
  {
    "id": "iron-stance",
    "tier": 1,
    "activation": "passive",
    "ranked": true,
    "source": "Synthetic Core",
    "fr": {
      "name": "Posture de fer",
      "description": "Ajoute **+1 Encaissement** et résiste à [[states:staggered|Chancelant]]."
    },
    "en": {
      "name": "Iron Stance",
      "description": "Adds **+1 Soak** and resists [[states:staggered]]."
    }
  },
  {
    "id": "quick-step",
    "tier": 2,
    "activation": "active-maneuver",
    "ranked": false,
    "en": {
      "name": "Quick Step",
      "description": "Move one range band even while [[states:disoriented]]."
    }
  }
]
```

### Example: `common/talents/custom/homebrew.json` (synthetic)

```json
[
  {
    "id": "shield-ward",
    "tier": 2,
    "activation": "active-incidental-out-of-turn",
    "ranked": false,
    "source": "Campaign Homebrew",
    "fr": {
      "name": "Égide de garde",
      "description": "Subit **1 stress** pour réduire les dégâts d'une attaque de mêlée de 2."
    },
    "en": {
      "name": "Shield Ward",
      "description": "Suffer **1 strain** to reduce melee hit damage by 2."
    }
  }
]
```

## Cross-linking with markup

- **Rules & talents inside talent descriptions**: embed `[[<type>:<id>]]` or `[[<type>:<id>|<display>]]` inside `fr.description` / `en.description` (see [docs/rules-and-markup.md](rules-and-markup.md)). Tokens render as interactive hover/pin popups on the **Talents** tab and inside NPC talent popovers.
- **Talents inside NPC JSON**: reference any official or custom talent using `[[talents:<id>]]` or `[[talents:<id>|<display>]]` in NPC `talents`, `abilities`, `weapons[].qualities`, `equipment`, or `notes`:

```json
{
  "talents": [
    {
      "name": "[[talents:iron-stance|Iron Stance 2]]",
      "description": "Combines with [[talents:shield-ward]]."
    }
  ]
}
```

Hover, focus, or click a resolved talent token on an NPC card or Combat quick stats to open its popover with Tier, Activation, Ranked, Source, optional `Custom` badge, and inline **FR / EN** switch.

## Validation, warnings, and Refresh

- **Per-entry isolation**: invalid JSON or a non-array root rejects only that file; individual entry schema violations skip only the bad entry and emit a non-blocking `common/talents/<file>` (or `common/talents/custom/<file>`) warning.
- **Duplicate IDs**: official `talents/*.json` files are scanned before `talents/custom/*.json` (alphabetically). The first entry wins and later case-insensitive duplicates emit a non-blocking warning (custom talents never override official IDs).
- **Broken links**: unresolved `[[talents:<id>]]` tokens in NPCs and unresolved `[[type:id]]` tokens inside talent descriptions render as plain text without brackets and emit non-blocking warnings.
- **CLI check**: validate any talent file (schema + intra/cross-file duplicate IDs) locally with `pnpm validate:talent <path>`.
- **Endpoint**: `GET /api/talents` serves `{ talents, warnings }`; it reads `common/rules/` to check the references in talent descriptions, and each warning names the citing file.
- **Failure**: if `GET /api/talents` fails, the Combat, PNJ and Talents Pages show the error; other Pages keep working.
- **Reload**: click **Refresh** in the top bar after editing files in `<DATA_DIR>/common/talents/` to reload immediately without restarting the server.
