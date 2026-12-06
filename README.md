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
  music.json
  rules/
    <type>.json
  talents/
    *.json
    custom/
      *.json
  <world>/
    music.json
    npcs/
      *.json
    assets/
      <portrait>
    scenario.md
```

See [docs/rules-and-markup.md](docs/rules-and-markup.md) for the shared rules
file format and `[[type:id]]` NPC markup syntax,
[docs/talents.md](docs/talents.md) for the bilingual Genesys talents format and
`[[talents:<id>]]` markup, and [docs/music.md](docs/music.md) for the
`music.json` background music format.

## Development

Start both `server/` and `web/` concurrently (Vite proxies `/api` to the local
server):

```bash
pnpm dev
```

## Quality checks

| Command                       | Description                                                              |
| ----------------------------- | ------------------------------------------------------------------------ |
| `pnpm lint`                   | Run oxlint across workspaces                                             |
| `pnpm format`                 | Format files with Prettier                                               |
| `pnpm format:check`           | Check formatting with Prettier                                           |
| `pnpm typecheck`              | Run TypeScript type checking                                             |
| `pnpm test`                   | Run tests with Vitest                                                    |
| `pnpm check`                  | Lint, format check, typecheck and test; the `pre-push` git hook runs it  |
| `pnpm build`                  | Type-check and build workspaces                                          |
| `pnpm validate:npc <path>`    | Validate an NPC JSON file against `npcSchema` and assets                 |
| `pnpm validate:talent <path>` | Validate a talent JSON file against `talentFileSchema` and duplicate IDs |

## RPG authoring skills

Repo-local agent skills live in `.agents/skills/`. They default to French unless
another language is requested (`rpg-chatgpt-image-prompt` runs Q&A in French and
outputs English image prompts by default) and read `DATA_DIR` from `.env` (or
the `DATA_DIR` environment variable; optional for standalone image prompts):

| Skill                      | Purpose                                                                                              |
| -------------------------- | ---------------------------------------------------------------------------------------------------- |
| `rpg-new-world`            | Scaffold `<DATA_DIR>/<world>/` with `npcs/`, `assets/`, and a French GFM `scenario.md`               |
| `rpg-scenario-template`    | Generate `<DATA_DIR>/<world>/scenario.md` from the colocated GFM template                            |
| `rpg-create-npc`           | Interactively create a Genesys NPC JSON file (with optional rules/talents markup) and validate it    |
| `rpg-create-custom-talent` | Interactively create a homebrew Genesys talent in `<DATA_DIR>/talents/custom/` and validate it       |
| `rpg-chatgpt-image-prompt` | Interactively craft a read-only, copy-pasteable ChatGPT image prompt using optional campaign context |
