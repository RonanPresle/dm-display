# dm-display

## Prerequisites

- Node.js `26.12.0` (pinned in `.nvmrc`)
- pnpm `12.11.2` (declared in `package.json` `packageManager`)

## Setup

```bash
pnpm install
cp .env.example .env
```

Edit `.env` and set `DATA_DIR` to your locally synced Proton Drive data folder
(and optionally `PORT`, which defaults to `3001`).

### Data folder layout

```text
<DATA_DIR>/
  common/
    music.json
    skills.json          # Custom Skills only
    rules/
      qualities.json
      states.json
    talents.json         # Custom talents only
    images/
  worlds/
    <world>/
      music.json
      npcs/
        *.json
      images/
        <portrait path>
      scenario.md
```

DATA_DIR holds only `common/` (what every World shares) and `worlds/` (one
folder per World); see [ADR 0002](docs/adr/0002-data-dir-layout.md).
Moving from the older flat layout? Follow
[docs/data-dir-migration.md](docs/data-dir-migration.md).

A World's `scenario.md` is plain GFM shown on the Scénario Page, with a table
of contents. It can cite the World's NPCs with `[[npcs:<stem>]]` (or
`[[npcs:<stem>|<display>]]`) and any Illustration with
`[[illustrations:<id>]]` (or `[[illustrations:<id>|<display>]]`); the cited ones
fill the References column. An unresolved reference reads as plain text and the
endpoint reports a warning (see
[docs/rules-and-markup.md](docs/rules-and-markup.md#scenario-references)).

See [docs/rules-and-markup.md](docs/rules-and-markup.md) for the shared rules
file format and `[[type:id]]` NPC markup syntax,
[docs/talents.md](docs/talents.md) for the bilingual Genesys talents format and
`[[talents:<id>]]` markup, [docs/skills.md](docs/skills.md) for the Skills
list, [docs/illustrations.md](docs/illustrations.md) for the
`illustrations.json` catalogs, and [docs/music.md](docs/music.md) for the
`music.json` background music format.

## Development

Start both `server/` and `web/` concurrently (Vite proxies `/api` to the local
server):

```bash
pnpm dev
```

### Game session

At the table, run the production build of the web app. React's development
build is noticeably slower, so `pnpm start` builds `web/` and serves it with
`vite preview` next to the server; `/api` is proxied exactly as in `pnpm dev`. It listens on the same port as
`pnpm dev` (5173, fixed), so the browser keeps your combat and preferences when
you switch; stop `pnpm dev` first. The E2E suite picks its own ports and is
unaffected.

```bash
pnpm start
```

Use `pnpm dev` while changing code (hot reload); use `pnpm start` to play or to
measure performance. Rerun `pnpm start` after a code change to rebuild.

## Quality checks

| Command                                 | Description                                                                                                            |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `pnpm lint`                             | Run oxlint across workspaces                                                                                           |
| `pnpm format`                           | Format files with Prettier                                                                                             |
| `pnpm format:check`                     | Check formatting with Prettier                                                                                         |
| `pnpm typecheck`                        | Run TypeScript type checking                                                                                           |
| `pnpm test`                             | Run tests with Vitest                                                                                                  |
| `pnpm check`                            | Lint, format check, typecheck and test; the `pre-push` git hook runs it                                                |
| `pnpm build`                            | Type-check and build workspaces                                                                                        |
| `pnpm format:data`                      | Merge a leftover `common/talents/` and rewrite every JSON file of `DATA_DIR` in canonical form (stop the server first) |
| `pnpm validate:data [<path>…] [--json]` | Print the app's warnings about the given files or folders of `DATA_DIR` (all of them without a path)                   |
| `pnpm validate:npc <path>`              | Alias of `validate:data`                                                                                               |
| `pnpm validate:talent <path>`           | Alias of `validate:data`                                                                                               |
| `pnpm validate:illustrations [--json]`  | Check every `illustrations.json` (entries, image files, duplicate ids); `--json` adds the title translation report     |
| `pnpm validate:translations [--json]`   | List French texts with no English translation, per file and field                                                      |
| `pnpm generate:schemas`                 | Rewrite the JSON Schemas in `schemas/` from the zod schemas                                                            |
| `pnpm generate:openapi`                 | Rewrite the API contract `openapi.json` from `shared/src/openapi.ts`                                                   |
| `pnpm generate:api-types`               | Rewrite the web client's types `web/src/api/schema.d.ts` from `openapi.json`                                           |

### JSON Schemas of data files

`schemas/` holds the JSON Schema of each data file, generated from the zod
schemas in `shared/` (`pnpm generate:schemas`; `pnpm test` fails when they are
out of date). They describe what authors write; business checks (unique ids,
critical injury ranges, portrait paths) stay with `pnpm validate:*`.

An NPC file (`npc.schema.json`), `music.json` (`music.schema.json`), `talents.json` (Custom talents, `talents.schema.json`), `skills.json` (Custom Skills, `skills.schema.json`), `illustrations.json` (`illustrations.schema.json`), `states.json` and `qualities.json`
(`rules.schema.json`) may name their schema in a `$schema` key,
which the app ignores. Its value is the path to the schema relative to the
data file, for example `"../../../../dm-display/schemas/npc.schema.json"`
when DATA_DIR sits next to the clone (the repo is private, so no public URL).
`music.json`, `skills.json`, `illustrations.json` and `talents.json` are objects,
`{ "$schema": ..., "entries": [...] }`; the old top-level array of music or
talents is rejected with a warning.

## RPG authoring skills

Repo-local agent skills live in `.agents/skills/`. They default to French unless
another language is requested (`rpg-chatgpt-image-prompt` runs Q&A in French and
outputs English image prompts by default) and read the `DATA_DIR` environment
variable, else `DATA_DIR` from `.env` (optional for standalone image prompts):

| Skill                      | Purpose                                                                                                              |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `rpg-new-world`            | Scaffold `<DATA_DIR>/worlds/<world>/` with `npcs/`, `images/`, and a French GFM `scenario.md`                        |
| `rpg-scenario-template`    | Generate `<DATA_DIR>/worlds/<world>/scenario.md` from the colocated GFM template                                     |
| `rpg-create-npc`           | Interactively create a Genesys NPC JSON file (Skills, talents and qualities by id, optional English) and validate it |
| `rpg-create-custom-talent` | Interactively create a homebrew Genesys talent in `<DATA_DIR>/common/talents.json` and validate it                   |
| `rpg-chatgpt-image-prompt` | Interactively craft a read-only, copy-pasteable ChatGPT image prompt using optional campaign context                 |
| `rpg-add-illustration`     | Copy an image into a World's or Common's `images/` and add it to `illustrations.json`, then validate it              |
| `rpg-translate-data`       | Add missing English to existing data files from the `validate:translations --json` report, until it is clean         |

The rules they share for writing and translating game data live in
`.agents/skills/data-writing-rules.md`.
