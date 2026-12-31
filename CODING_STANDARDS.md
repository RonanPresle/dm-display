# Coding standards

These are the rules to keep in mind when writing or reviewing code in this repo. Each rule gives the essence and, where it helps, an example from this codebase.

If a rule can be checked mechanically, it belongs in oxlint or CI as well as here. This file is for rules that need judgement.

`.oxlintrc.json` enforces part of rule 1.1 (no `any`, no `as` or `!` outside tests, no `@ts-` comments), rule 2 (`complexity` max 15) the first point of rule 3.1 (`no-throw-literal`) and rule 3.2 (`no-floating-promises`, `no-misused-promises`). The last two need type information, so `pnpm lint` runs oxlint with `--type-aware` (via `oxlint-tsgolint`). It also enforces the literal part of rule 7 outside tests: `react/jsx-no-literals` rejects text written as JSX children, and the local `dm-display/no-literal-props` plugin (`web/lint/no-literal-props.ts`) rejects a string literal, or a template string with words around its values, in `aria-label`, `title`, `placeholder`, `alt` or `label`. A glyph that is not language (`×`, `+`, `:`) goes in an expression: `{"×"}`. `no-restricted-imports` keeps the server's layers one way, `http/` → `domain/` → `storage/` (ADR 0007). It also keeps `node:fs` out of `domain/`, and `mkdir` out of the server except `storage/dirs.ts`, whose folders stay in `DATA_DIR`. `no-restricted-globals` rejects `setTimeout`, `clearTimeout`, `setInterval` and `clearInterval` in `web/src` (rule 5.2) outside `web/src/utils/timers.ts`, tests aside.

The same plugin enforces rule 9.1 outside tests: `dm-display/theme-colors` (`web/lint/theme-colors.ts`) rejects a Tailwind palette colour (`slate-800`, `red-300`…) or a `dark:` variant in any string. Files not yet restyled to GM Screen v2 are listed in the last override of `.oxlintrc.json`; take a file off that list when its page moves to the design.

## 1. Types

### 1.1 Every `any` is a leak

- Give a known shape a named type. Give an unknown shape `unknown`, then narrow it.
- A type assertion (`as T`, `<T>x`, `x!`) is a hidden `any`: it silences the compiler without checking anything. Narrow instead. `as const` and `satisfies` are fine.
- No `@ts-ignore` or `@ts-expect-error` in production code.
- Narrow a third-party type once, in a small helper, rather than repeating the assertion at every call site. Example: Node errors are `unknown` in a `catch`. Read their `code` through one helper such as `errCode` in `server/src/storage/errors.ts`, not with `(err as NodeJS.ErrnoException)` in each scanner.
- In tests, a cast to build a partial fake of a third-party type is tolerated.

### 1.2 Validate untrusted data once, at the edge

- Data from outside the program is `unknown` until it is validated. Here that means files under `DATA_DIR` (NPCs, talents, rules, music), `/api/*` responses read by the web app, `localStorage` and environment variables.
- Parse it with the zod schemas in `shared/` where it enters, and pass typed values inward. Inner code trusts its types and does not re-check them.
- The schema is the single source of truth for a shape. Derive the type from it (`z.infer`) rather than writing it twice.
- Example: `useApiResource` parses each `/api/*` body with its schema (`apiWorldsResponseSchema`, `apiNpcsResponseSchema`, ...) instead of trusting `(await res.json()) as ApiWorldsResponse`.

## 2. Functions stay simple

- Keep cyclomatic complexity at or below 15.
- Over the limit, extract helpers or move the decision into a lookup table (like `IMAGE_TYPES` in `shared/`). Don't silence the linter.

## 3. Errors and async

### 3.1 Throw `Error`s, never swallow the unexpected

- Throw an `Error` or a subclass. A thrown string or plain object loses its stack trace and fails `instanceof Error`.
- Handle only the failure you expect, and rethrow the rest. Example: a missing optional file (`ENOENT`) becomes an empty result or a validation warning; any other I/O error is rethrown.
- An invalid data file must not crash the server. It becomes a `ValidationWarning` shown to the GM, and the other files still load.

### 3.2 Every promise is awaited, handled, or marked `void`

- Await a promise, or `.catch` it where it is created.
- For intentional fire-and-forget (entry points, event handlers), write `void promise` and make sure its errors are handled. Example: `void startServer(...).catch(...)` in `server/src/index.ts`.
- Don't pass an async function where a void callback is expected, such as `forEach` or a React event handler, unless it handles its own errors.
- A fetch that can be superseded (refresh, world switch) is aborted, and its late result is ignored. See the `AbortController` in `useApiResource`.

## 4. Function signatures

- Be suspicious of optional parameters. Callers forget them, and the default is silently wrong for them.
- Prefer a required parameter. Correctness beats backward compatibility.
- An optional parameter is fine when it exists to inject a dependency for tests and the default is the real one (see 5.3).

## 5. Module design

### 5.1 Deep modules

- Give a module a small interface and a rich implementation.
- Avoid shallow modules made of pass-through functions. Hide complexity inside instead of spreading it across callers.

### 5.2 Global APIs have one owner

- Access `process.env`, `fetch`, `localStorage`, `Date`, `Math.random`, timers and `console` in one place per concern, and inject them elsewhere.
- Read environment variables at the entry point (`server/src/index.ts`, the `validate:*` CLIs), validate them immediately, and fail with an error that names the variable. Example: `parsePort(process.env.PORT)`.

### 5.3 Design for testability

1. Accept dependencies rather than reaching for globals. Example: `loadCombatState(storage?)` in `web/src/utils/combatState.ts` takes a `Storage`.
2. Return results rather than producing side effects.
3. Keep the surface small.

### 5.4 Decisions live in pure functions, not in React state

- Put state transitions in pure functions under `web/src/utils/` and test them directly. Hooks stay thin: they hold the state and call those functions. Example: `useCombat` delegates every change to `combatState.ts`.
- Derive values with `useMemo` or plain computation. Don't mirror one piece of state into another with `useState` plus `useEffect`.
- Use `useEffect` only to sync with the outside world (fetch, `localStorage`, the YouTube player, DOM listeners).

## 6. Domain consistency

- When a change alters what an entity is (an NPC, talent, rule, combatant or track gains a field, a new type or a new markup kind), update every place that describes it in the same change:
  - the zod schema in `shared/` and the server scanners and `validate:*` CLIs;
  - the views, filters, search and counts in `web/`;
  - the reference docs in `docs/` (`talents.md`, `rules-and-markup.md`, `music.md`);
  - the authoring skills in `.agents/skills/` (for example `rpg-create-npc`);
  - the E2E fixtures in `e2e/fixtures/data/`.
- Drift between them produces results that are silently wrong, or data files the GM authors that no longer validate.

## 7. Interface text

- Every string the GM can see goes through the interface catalog in `web/src/i18n/catalog.ts` (ADR 0003), with a French and an English text. `en` is typed from `fr`, so a key missing from either fails `typecheck`.
- The server never sends display text. An error or warning crosses the API as a code with params; every code and its params are listed in `ERROR_CODES` in `shared/`, and both catalogs must translate each one. The web app shows them with `translateError`, which falls back to "Erreur inconnue (code)" for a code it does not know.
- Game data (names, descriptions, notes) is not interface text: it carries its own translations.

## 8. Testing

- Test behaviour through public interfaces (rendered components, hook results, HTTP responses), not implementation details.
- Mock only at system boundaries: `fetch`, `localStorage`, time, the YouTube IFrame API and the file system when a temp directory is impractical. Never mock your own modules. If that is hard, the interface needs redesigning.
- A fake of a boundary reproduces the behaviour the code relies on, not just return values: calling convention, DOM changes, event order. Example: the YouTube fake in `web/src/test/fakeYoutube.ts` requires the player as `this` and replaces its element with an `<iframe>`, like the real API.
- A hook or component whose effect starts async work (a fetch, loading the YouTube API) has a test that mounts it under `<StrictMode>`. StrictMode runs effects twice, and the second run must not duplicate the work.
- Label text shown through `StableText` holds both Languages in the DOM, the other one `aria-hidden`. Query it by accessible name (`getByRole(..., { name })`), not by `textContent`.
- Every test must be able to fail for a plausible bug a user would see. If you can't name that bug, don't write the test.
- Tests never read the GM's real `DATA_DIR`. Server tests write to a temp directory. E2E tests run against `e2e/fixtures/data/`, and fixtures stay synthetic.
- A rule with a threshold or a range is tested at its edges: below, on, just past, and at twice the threshold (for example 0, t, t+1, 2t). The off-by-one hides exactly there, and a mid-range case passes whether or not the edge is right.

## 9. Styling

### 9.1 Colours are theme tokens

Colour with the tokens of `web/src/index.css` (`text`, `bg`, `surface`, `divider`, `neutral-*`, `accent-*`, `accent-2-*`). `[data-theme="dark"]` redefines them, so one class serves both themes: a `dark:` override or a panel pinned to `data-theme="dark"` forks the look of a shared component. A colour the design needs and no token holds goes into `index.css` as a token first.

### 9.2 A primitive merges its caller's classes

A `ui/` primitive that takes `className` combines it with `twMerge`, as `Button` does, so the caller's utility replaces the primitive's. Tailwind orders conflicting utilities by its stylesheet, not by the class string, so a plain join lets either win; an `!` override in a caller is the sign of a missing merge.
