# Writing game data

Judgement rules for writing or translating a data file in `DATA_DIR` (ADR 0003, `docs/adr/0003-translation-model.md`). The file's fields, types and limits live in its JSON Schema, `schemas/<kind>.schema.json`; the `validate:*` scripts check them. This file holds what no schema can check.

## Vocabulary by id

- **Skills**, talents and qualities are written by id: Skill ids from `<DATA_DIR>/common/skills.json`, talent ids from `<DATA_DIR>/common/talents/` (with `custom/`), quality ids from `<DATA_DIR>/common/rules/qualities.json`. Every id comes from those files. When the one you need is missing, ask the user, or offer to add the Skill, talent or quality first.
- Characteristics, ranges, difficulties, adversary types and talent activations are the enum values of the schema (`brawn`, `engaged`, `nemesis`, `active-maneuver`…). The app labels them in each **Language**, so the data holds the value alone.
- Free text cites a rule or talent with `[[type:id]]` or `[[type:id|display]]` when the id exists, and plain words otherwise.

## Free text: plain string or `{ fr, en }`

- French is the **Source language**: every free-text field has French. French alone is a plain string; with a **Translation** the field becomes `{ "fr": "…", "en": "…" }`.
- Translate field by field, each one complete on its own: the app shows the English field next to other fields that may still fall back to French.
- A field whose English is the same as its French (a bare proper name) is still written `{ "fr": "Eldoria", "en": "Eldoria" }`: a plain string counts as a missing **Translation**.
- Scenario Markdown (`scenario.md`) is shown as written, in one language.

## Names

- A person's name stays as written in both languages. Titles and epithets around it are translated: `Capitaine Elsa Vorn` → `Captain Elsa Vorn`, `Bram le Borgne` → `Bram the One-Eyed`.
- Places and factions are translated when the name means something to a French reader (`La Forge Noire` → `The Black Forge`, `la Garde du Port` → `the Harbour Guard`) and kept when it is a proper name (`Eldoria`, `Kharzul`).

## Game wording

Game terms use the official Genesys wording of each language, the words the screen already shows:

1. **Skill** names: `name.fr` and `name.en` in `<DATA_DIR>/common/skills.json` (`Athlétisme` → `Athletics`, `Discrétion` → `Stealth`).
2. The interface catalog, `web/src/i18n/catalog.ts`: the `fr` and `en` objects label characteristics, ranges, difficulties, adversary types and activations (`Vigueur` → `Brawn`, `Sbire` → `Minion`).
3. A term found in neither: the Genesys Core Rulebook wording in that language. Ask the user when unsure, and reuse their answer for the rest of the file.

## Markup and numbers

- Inside `[[type:id|display]]`, only `display` is translated; `type` and `id` stay as written. `[[type:id]]` stays whole.
- Markdown structure stays the same in both languages: emphasis, lists, line breaks, links.
- Numbers, ranks, ratings and dice counts are copied as written.
