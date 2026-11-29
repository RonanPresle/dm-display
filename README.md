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
  <world>/
    npcs/
      *.json
    assets/
      <portrait>
    scenario.md
```

## Development

Start both `server/` and `web/` concurrently (Vite proxies `/api` to the local
server):

```bash
pnpm dev
```

## Quality checks

| Command             | Description                     |
| ------------------- | ------------------------------- |
| `pnpm lint`         | Run oxlint across workspaces    |
| `pnpm format`       | Format files with Prettier      |
| `pnpm format:check` | Check formatting with Prettier  |
| `pnpm typecheck`    | Run TypeScript type checking    |
| `pnpm test`         | Run tests with Vitest           |
| `pnpm build`        | Type-check and build workspaces |
