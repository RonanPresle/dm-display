# dm-display

## Prerequisites

- Node.js `26.12.0` (pinned in `.nvmrc`)
- pnpm `12.11.2` (declared in `package.json` `packageManager`)

## Setup

```bash
pnpm install
```

## Development

Start the local Vite dev server for `web/`:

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
