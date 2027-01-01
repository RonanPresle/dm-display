# Adding a write path and its editor

The seams an entry goes through, contract to screen. Layer rules: ADR 0007. Contract: ADR 0006.

## Which shape is the new thing?

- **An entry of a catalog file** (talent, Skill, state, quality, Illustration): add a descriptor in `server/src/domain/catalog-resource.ts`. `catalog-writes.ts` and `http/write-handlers.ts` then do the work.
- **A file of its own** (NPC): `server/src/domain/npc-writes.ts`, `http/npc-handlers.ts`, `storage/document-writer.ts`.
- **A whole text file** (Scenario) or a whole list (tracks): `writeTextFile` in `storage/writer.ts`, `replaceEntries` in `storage/catalog-writer.ts`.
- **Image bytes**: `uploadImage` in `web/src/api/client.ts`. Images are create-only (ADR 0004), so upload first, then write the entry that names the file.

## Server

1. Declare the operation in `shared/src/openapi.ts`, then run `pnpm generate:openapi` and `pnpm generate:api-types`.
2. A new refusal code goes in `shared/src/error-codes.ts` with a French and an English text in `web/src/i18n/catalog.ts`.
3. A write schema keeps only the keys it declares, and accepts `source`: a duplicate's draft drops it, or the Custom entry claims a book.
4. A handler is built by `getHandler` (`http/exchange.ts`) or by `createHandler`, `replaceHandler`, `fileHandler` or `deleteHandler` (`http/write-exchange.ts`), which run path, DATA_DIR, media type, precondition, body and reply in order. Give it the params, the schema and one domain call.
5. HTTP tests start from `writeServer()` in `server/src/http/test/write-server.ts`, a copy of the E2E fixtures.

## Web

1. Calls go in `api/client.ts`.
2. An `EntryAccess` (and `CreateAccess`) in `utils/<kind>Draft.ts` drives `useEntryEditor` / `useNewEntry`: load, stale-ETag conflict, save and delete come with them. Its functions answer an `Outcome` (`utils/apiResponse.ts`): build them with `outcomeOf` (`fileOutcomeOf` for a whole file, `deleted` for a DELETE) and refuse with `refused(code)`. Status codes and headers stay in `utils/apiResponse.ts` and `api/client.ts`. `onSaved` gets the draft as sent; `onStale` says that the lists may be stale though nothing was saved (a move stopped halfway, a conflict, an entry gone).
3. The panel is `components/EntryPanel.tsx`: hand it the whole `editor`. It requires a French name, runs `valid` before Save and Overwrite alike, and wires Delete. Toasts come from `useEntryToasts`, and `PageEditor` hides an editor with its Page; an editor without one builds on `components/EditorPanel.tsx`. Copy the closest editor: `TalentEditor`, `RuleEditor`, `IllustrationEditor`, `NpcEditor`, `TrackEditor`. A refused save's field errors and footer text come from `entryIssues` and `formError` (`utils/editorState.ts`).
4. Delete counts what cites the entry with `useUsageQuestion`; the counting is `shared/src/entry-usage.ts`.
5. Each kind has a hook (`useNpcEditor`, `useTalentEditor`, `useRuleEditor`, `useIllustrationEditor`, `useTrackEditor`) that owns what opens its editor and what its writes change around it: selection, highlight, the fight, the refresh. `App.tsx` spreads its `slot` on the editor's slot. An editor asked to switch entry `leave`s first (`useEditorTarget`), and a save, a delete and `onStale` all refresh. What each kind makes stale is the `STALE_AFTER` table of `hooks/useGameData.ts`: a new kind, or a new warning that names an entry, changes that table. Test a sequence in `hooks/useEditors.test.ts`, without the whole GM screen.

## Tests

- Component tests use `fakeApi()` (`web/src/test/fakeApi.ts`): serve a write as `"PUT /api/..."`, read `writes` (body, `ifMatch`, `ifNoneMatch`).
- A write leaves untouched entries as stored, unknown keys and spacing included: test it with a file that holds both.
- E2E specs that write use `withTempServer` (`e2e/temp-server.ts`).
- Each editor's E2E covers:
  - a refused save, whose translated error names the field. When the form blocks every invalid field before the request, link the written file out of `DATA_DIR` and assert the `403` text instead;
  - the `412` prompt (edit the file on disk between open and save), once with Reload and once with Overwrite.
- A new button on a Page changes its screenshot baselines in `e2e/*-snapshots/`.
