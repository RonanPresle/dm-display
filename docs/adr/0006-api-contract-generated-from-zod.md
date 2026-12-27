# The API contract is generated from the zod schemas

The GM screen's API is described by one OpenAPI file, `openapi.json` at the repo root. Nobody writes it by hand: `pnpm generate:openapi` builds it with `zod-openapi` from one module, `shared/src/openapi.ts`, which declares every operation: path, `operationId`, parameters, request and response bodies, and error responses (400 with `{ path, code, params }` as in ADR 0003, 403, 404, 412, 428). The existing GET endpoints are declared there too. The bodies are the zod schemas `shared/` already has, the same ones that `pnpm generate:schemas` turns into `schemas/*.schema.json` and that `validate:*` and the server use to read DATA_DIR. The generated file is committed, and a unit test fails when it is out of date, as `generate-schemas.test.ts` already does for `schemas/`.

The committed file drives **routing** (`openapi-backend` dispatches by `operationId`) and the **web client** (`openapi-typescript` types, `openapi-fetch` calls). It does not validate requests: handlers parse their input with zod, so there is one validator and the ADR 0003 error codes stay the same. The contract's own validator checks responses in contract tests only.

## Considered options

- **Hand-written OpenAPI YAML, zod written beside it**: every DATA_DIR shape would live in two places and drift.
- **Hand-written OpenAPI YAML, zod and `schemas/` generated from it**: one source, but the DATA_DIR schemas would follow from an HTTP description, a second generator would replace the one that already works, and zod-only checks (refinements, transforms) would have nowhere to live.
- **Code-first framework (Hono + `@hono/zod-openapi`, Fastify)**: generates the contract too, but ties routing to a framework swap for about 15 routes, and the routes, not a file, would be what the client is built from.
- **Validate requests with the contract (ajv)**: two validators that disagree on error shapes, and a mapping from ajv errors onto the ADR 0003 codes.

## Consequences

- The map's earlier "OpenAPI first" rule now reads: the contract is generated from the zod schemas and committed; it drives routing and the web client; zod validates.
- Changing an API shape means changing a zod schema or `shared/src/openapi.ts`, then running `pnpm generate:openapi`. The test catches a forgotten run.
- The web client is still built only from the contract, never by importing server code; it keeps parsing responses with the shared zod schemas, and a type-level test catches drift between `z.infer` and the generated types.
- TypeScript 7 breaks `openapi-typescript` inside the workspace; the client generator runs through `pnpm dlx` with a pinned version.
