# Shared Rules & NPC Markup

The **Official** states and qualities (Core Rulebook, `shared/src/official/rules/`) ship with the app, in French and English, each naming its book in `source`. The **Custom** Rules are the game master's own and live in **Common**, in `<DATA_DIR>/common/rules/` (kept out of git). `GET /api/rules` serves the Official Rules first, then the Custom ones; a Custom Rule reusing an Official id is dropped with a duplicate warning. Rules power both the slide-over **Rules** reference drawer and inline hover/pin popups on NPC stat blocks.

## Folder layout

```text
<DATA_DIR>/
  common/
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
- Only regular, non-hidden `.json` files directly inside `<DATA_DIR>/common/rules/` are scanned (subdirectories, symlinks, and non-`.json` files are ignored).
- `common/rules/` holds exactly these two files; any other `.json` file there is ignored with an "unknown rules file" warning. There are no custom rule types.
- `states.json` and `qualities.json` give the markup `<type>` keys `states` and `qualities`. `skills` is a Rule markup type with no rule file: `[[skills:<id>]]` cites an Official or Custom Skill (see [docs/skills.md](skills.md)); an unknown id is an `unknownRule` warning. With `talents` (see [docs/talents.md](talents.md)), `npcs` and `illustrations`, these are the only markup types. `npcs` and `illustrations` are reserved for a Scenario's references (see [below](#scenario-references)), so `rules/npcs.json` and `rules/illustrations.json` are invalid file names, ignored with the same "unknown rules file" warning.
- Never write an Official Rule in these files: it is dropped with a "duplicate rule id" warning. A missing file is valid.
- `GET /api/rules` serves them as `{ states, qualities, criticalInjuries, warnings }`; a bad file empties only its own block, a bad entry costs only itself.
- The critical injury table is not a rule type and has no file: it is Official only (see [below](#critical-injury-table)) and cannot be cited with `[[…]]`. A leftover `critical-injuries.json` is ignored with an "unknown rules file" warning.

## Rule file JSON schema

`states.json` and `qualities.json` must match `ruleFileSchema`. Their chip names ("États", "Qualités") come from the interface catalog; a `label` field in the file is ignored. An optional `source` names an Official book; leave it out on a Custom Rule.

| Field                   | Required | Rules                                                                   |
| ----------------------- | -------- | ----------------------------------------------------------------------- |
| `entries`               | Yes      | Array of rule entries (a repeated case-insensitive `id` is dropped)     |
| `entries[].id`          | Yes      | Slug `^[a-z0-9][a-z0-9_-]*$` (trimmed and normalized lowercase)         |
| `entries[].name`        | Yes      | Free text: a French string, or `{ "fr": …, "en": … }` with at least one |
| `entries[].description` | Yes      | Free text, like `name`; GFM Markdown (raw HTML is escaped)              |

The Rules drawer and the rule popovers show each text in the screen Language. A text missing in that Language shows its French (or, when only English exists, its English) with a "FR seul" / "EN only" badge. The drawer search matches both languages.

Each Rule card in the drawer and each rule popover, nested ones included, shows the Rule's origin: an Official Rule its book, a Custom Rule (no `source`) the same `Maison` / `Homebrew` badge as a Custom talent. This holds for states, qualities and Skills. The drawer has no Origin filter.

The drawer's **Blessures critiques** / **Critical injuries** chip shows the Official d100 table (the open last row shows `N+`, N being its `min`, e.g. `151+`). A control adds +10 per Critical already suffered to the roll and highlights the resulting row; the search matches names and descriptions only, never roll ranges. Row texts use the rule markup, so a Condition they name opens its popover.

Popovers nest: a Reference inside a popover (rule or talent) opens a child, with no depth limit, and the same entry may appear again deeper. Opening a sibling replaces the unpinned sibling and its children. Unpinned popovers close about 200 ms after the pointer leaves the chain; `×` closes a popover and its children.

### Example: `common/rules/qualities.json`

The Core Rulebook qualities (Pierce, Vicious, ...) are Official: a Custom quality reusing one of their ids is dropped with a duplicate warning.

```json
{
  "entries": [
    {
      "id": "keen",
      "name": "Keen",
      "description": "Ignores **1 point of Soak** per rating of Keen on a hit."
    }
  ]
}
```

### Example: `common/rules/states.json`

The Official states are `staggered`, `immobilized` and `disoriented`; a Custom state needs another id.

```json
{
  "entries": [
    {
      "id": "prone",
      "name": { "fr": "À terre", "en": "Prone" },
      "description": {
        "fr": "Le personnage est **au sol**.",
        "en": "The character is **on the ground**."
      }
    }
  ]
}
```

## Critical injury table

The d100 critical injury table is Official content (ADR 0005): the Core Rulebook's Table I.6-10 (p. 115), in French and English, lives in `shared/src/official/rules/core-critical-injuries.ts`. It cannot be extended or replaced from the DATA_DIR. `GET /api/rules` serves it as `criticalInjuries`, with an empty DATA_DIR too.

Each row has `min`, an optional `max`, a bilingual `name` and `description`, a `severity` (`easy`, `average`, `hard` or `daunting`, the difficulty to heal) and `source` (`core`). Rows run from 1 with no gap or overlap; only the last row (151+, death) omits `max` and `severity`. A shared test checks the ranges, both languages and that every Reference resolves.

A row's texts name Conditions with References, e.g. `[[states:staggered|sonnée]]`: the Combatant card's crit list shows them as rule popovers.

## Explicit type-linked markup syntax

Reference shared rules inside NPC JSON using double-bracket tokens:

- `[[<type>:<id>]]` — displays the resolved rule's `name` (or `<id>` if unresolved).
- `[[<type>:<id>|<display>]]` — displays custom `<display>` text verbatim (useful for rated qualities or inflected wording).

Rules:

- A field is read as Markdown: a Reference inside a code span or block is literal text, neither warned about nor listed. In a table row, the pipe of a labelled Reference is written `\|` (`[[states:stun\|Stunned]]`), or it would end the cell; the editors' Reference picker and table block write it so.
- `<type>` and `<id>` are matched case-insensitively (`[[Qualities:Pierce|Pierce 2]]` resolves `qualities:pierce`).
- `<display>` must be non-empty when trimmed and cannot contain `[`, `]`, or `|`.
- Malformed or unmatched brackets stay untouched as plain text.
- Markup is parsed, validated, and rendered in free text: `talents[].note`, `abilities[].name`, `abilities[].description`, `equipment[]`, and `notes` (each language of a `{ fr, en }` text). Use `[[talents:<id>]]` or `[[talents:<id>|<display>]]` to link shared Genesys talents (see [docs/talents.md](talents.md)). Talents, qualities and Skills of an NPC are listed by id (see below), not with markup.
- On the sheet, `abilities[].description`, `talents[].note` and `notes` are read as GFM Markdown, as Rule and talent descriptions are (Rules drawer cards included, with their References as popovers). A weapon quality is an id whose text is its Rule's `description`, so it is Markdown too. Names and `equipment[]` items are plain text with References.
- Hover or focus a resolved token to preview the rule; click (or press `Enter`/`Space`) to pin it open, and press `Escape`, click outside, or click the close button to dismiss.

### Example NPC JSON snippet

```json
{
  "abilities": [
    {
      "name": "Blinding Flash",
      "description": "Targets become [[states:disoriented|Disoriented for 1 round]]."
    }
  ],
  "equipment": ["Reinforced buckler ([[qualities:pierce|Pierce 1]])"],
  "notes": "Retreats if [[states:staggered]] twice."
}
```

## NPC fields that refer by id

An NPC file refers to Skills, talents and qualities by id (ADR 0003). It is a straight cut-over: the old shapes (Skill names, `[[...]]` strings in `talents` and `qualities`) are rejected with warnings, with no compatibility path.

```json
{
  "skills": [{ "id": "melee-light", "rank": 2 }, { "id": "vigilance" }],
  "talents": [
    { "id": "adversary", "rank": 1 },
    { "id": "iron-stance", "rank": 2, "note": "Holds the gate." }
  ],
  "weapons": [
    {
      "name": "Halberd",
      "skill": "melee-light",
      "damage": 7,
      "critical": 3,
      "range": "engaged",
      "qualities": [{ "id": "pierce", "rating": 2 }, { "id": "vicious" }]
    }
  ]
}
```

- `skills`: `{ id, rank? }` in file order, `id` being an Official or Custom Skill (see [docs/skills.md](skills.md)). No `rank` means a minion group skill. A weapon's `skill` is a Skill id too.
- `range`: `engaged`, `short`, `medium`, `long` or `extreme`; the app labels it in the screen Language.
- `qualities`: `{ id, rating? }`, `id` being an Official quality (Core Rulebook) or an entry of `common/rules/qualities.json`; the rating is optional and not checked.
- `talents`: `{ id, rank?, note? }`, `id` being a talent of `common/talents.json`. Adversary-only talents such as Adversary go in the common talent list. A ranked talent needs a `rank`; an unranked one must have none. The sheet shows the talent's name and rank as a reference, then the `note`, or the talent's own description when there is no `note`.
- An unknown Skill, talent or quality id, or a rank that does not match the talent's `ranked`, emits a warning (`unknownSkillId`, `unknownTalentId`, `unknownQualityId`, `talentRankMissing`, `talentRankNotAllowed`); the NPC still loads and its sheet shows the raw id.

## Free text in two languages

`name`, `abilities[].name`, `abilities[].description`, `weapons[].name`, each `equipment[]` item, `notes` and `talents[].note` are a French string, or `{ "fr": ..., "en": ... }` with at least one of them. The sheet shows the screen Language and falls back to French with no badge. Missing English texts appear in `pnpm validate:translations` and the Translations drawer. People's names stay untranslated by writing convention.

## Editing on the GM screen

The Rules drawer edits Custom states, qualities and Skills, and the PNJ Page edits NPCs. A save rewrites the file as canonical JSON (2-space indent, trailing newline). A delete moves the Rule or the NPC to the same path under `<DATA_DIR>/.trash/`, and its id is not reused. The screen may rewrite these files at any time.

## Warnings and Refresh

- Malformed JSON, an old top-level array (`catalogFileIsArray`), a root that is not `{ "entries": [...] }`, or case-colliding rule filenames reject only that file and emit a non-blocking `common/rules/<filename>` warning in the top banner. An invalid entry, or one repeating an earlier `id` of its file (`duplicateRuleId`), is skipped alone with a warning on its field.
- An unresolved `[[type:id]]` reference in a Custom state, quality or Skill emits a non-blocking warning on its file, from `GET /api/rules` or `GET /api/skills`; the entry still loads.
- The case of `states.json` and `qualities.json` does not matter: the GM screen saves into the file it reads, such as `States.json`.
- If `GET /api/rules` fails, the Combat, PNJ and Talents Pages and the **Rules** drawer show the error; other Pages keep working.
- Unresolved `[[type:id]]` references in a valid NPC render as plain `<display>` (or `<id>`) without brackets and emit a non-blocking `worlds/<world>/npcs/<npc>.json` warning without dropping the NPC.
- **Endpoint**: `GET /api/npcs` serves `{ npcs, warnings }`, every World's NPCs, each with its `world`. It reads `common/rules/`, `common/talents.json` and `common/skills.json` (plus the Official content) to check NPC references.
- **Failure**: if `GET /api/npcs` fails, the Combat and PNJ Pages show the error; other Pages keep working.
- After editing `<DATA_DIR>/common/rules/*.json` or NPC files on disk, click **Refresh** in the top bar to reload rules, popups, warnings, and the **Rules** drawer immediately without restarting the server.

## Scenario references

`GET /api/worlds/<world>/scenario` serves `{ scenario: { markdown }, warnings }`; a missing `scenario.md` is a 404 as before.

- `[[npcs:<stem>]]` and `[[npcs:<stem>|<display>]]` name the NPC `worlds/<world>/npcs/<stem>.json` of the Scenario's own World. A stem from another World is unresolved.
- `[[illustrations:<id>]]` and `[[illustrations:<id>|<display>]]` name an Illustration of any World or Common by its `illustrations.json` id (see [docs/illustrations.md](illustrations.md)).
- Each distinct unresolved `[[npcs:…]]` yields a warning `unknownNpcReference` at `worlds/<world>/scenario.md`.
- Each distinct `[[illustrations:…]]` that names no resolvable Illustration yields `unknownIllustrationReference` at the same path. Unknown, invalid, missing-file and duplicate ids are all unresolved. The catalog's own warnings are not repeated: they come through `GET /api/illustrations` only.
- The warnings drawer lists both under `worlds/<world>/scenario.md` once the selected World's Scenario has loaded; it shows only that World's.
- The Scenario page lists the resolved Illustrations in its References column after the PNJ, in order of first mention, built from `GET /api/illustrations`. Until that list has loaded the section is hidden and `[[illustrations:…]]` reads as plain text. An Illustration of another World than the Scenario's carries a World-name tag.
