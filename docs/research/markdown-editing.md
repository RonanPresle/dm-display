# Research: Markdown References and source editing

Ticket: #497, for the map #495 (rich text is edited as Markdown source with a toolbar and a live preview, never WYSIWYG, through one shared component). Researched on 2026-12-24.

## Question

Should `[[type:id|label]]` References and Markdown source editing stay custom, or move to libraries?

1. **Parsing.** Today a regex finds References. Compare it with a micromark/mdast extension that makes a Reference a real node.
2. **Editing.** The canvas needs toolbar toggles (bold, italic, heading levels, bullets, quote, table, "act" block), a slash menu at line start, a `[[` / `@` / Ctrl+K reference picker that inserts `[[type:id|label]]`, Enter continuing lists (pressed twice it ends the list), and a live preview. Compare CodeMirror 6 (and other editors) with a plain `<textarea>` plus our own helpers.

## Verdict

- **Keep the Reference grammar and the regex** (`shared/src/rule-markup.ts`). It is small, tested and correct for plain text. Move only _where_ it runs: today it runs over rendered React string children. Run it instead over mdast `text` nodes, in one remark plugin in `shared`, built on `mdast-util-find-and-replace` (already installed: remark-gfm uses it for autolinks). The web preview and the server scanners (`unresolved`, `cited`) then use the same tree and always agree.
- **No micromark extension and no wiki-link package.** A micromark extension is the most expensive option and still does not fix the one real bug (table pipes, see below). The wiki-link packages are stale or model something else.
- **Editor: a plain `<textarea>` plus our own helpers, no CodeMirror.** The canvas already draws a textarea. The feature list is short and fully specified. A textarea costs no bytes, inherits our theme tokens, keeps native French spellcheck and accessibility, and is easy to drive from user-event in jsdom and from Playwright. Wrap it all in one `MarkdownField` component: toolbar, textarea, picker and slash menu, plus a `SafeMarkdown` preview.
- **Write the editing logic as pure functions on `(text, selection) → (text, selection)`**: toggle a wrap, toggle a line prefix, continue a list, insert a block, find the reference trigger. Unit-test them with no DOM. Apply each edit through `execCommand("insertText")`, so native undo still works, with `setRangeText` as the fallback. This is the technique `@github/markdown-toolbar-element` uses. If CodeMirror is ever needed, the same functions map onto CodeMirror transactions.
- **Table rule, whatever we pick:** a Reference with a label inside a GFM table row must be written `[[type:id\|label]]`. The picker and the table block must insert `\|` on table rows, and `docs/rules-and-markup.md` must say so. The canvas's own sample Scenario (its "PNJ clés" table) has this bug today.

## Current implementation, measured

- `parseRuleMarkup` (70 lines) splits a string into text and `ref` segments with one regex. `references.ts` resolves them and gives `unresolved()` (server warnings) and `cited()` (the Scenario's References column). Both run `extractRuleRefs` over the **raw Markdown source**.
- `SafeMarkdown` renders with react-markdown + remark-gfm. With `renderText`, it re-runs the regex over each **string child** of `p`, `li`, headings, `strong`, `em`, `blockquote`, `th` and `td` (`withRenderText`). `RuleMarkupText` and `ScenarioText` turn the segments into popovers and buttons.

Probes against the installed remark-parse 11 + remark-gfm 4, and against `extractRuleRefs`:

| Source                               | Renderer (mdast text)                                   | Server (`extractRuleRefs` on source)                               |
| ------------------------------------ | ------------------------------------------------------- | ------------------------------------------------------------------ |
| `\| [[npcs:x\|Label]] \|` in a table | cell split in two: `[[npcs:x` / `Label]]`, no Reference | finds `npcs:x`                                                     |
| `\| [[npcs:x\\                       | Label]] \|` (escaped)                                   | one text `[[npcs:x\|Label]]`: works                                | **finds nothing**: no warning, NPC missing from References column |
| `` `[[npcs:ghost]]` `` (code span)   | literal code, no Reference                              | **finds `npcs:ghost`**: warning and `cited` for text shown as code |
| `[go [[states:prone]]](url)`         | link text, left literal (good)                          | finds it                                                           |
| `\[[states:prone]]`                  | escape consumed, still becomes a Reference              | finds it: no way to escape                                         |
| `[[states:prone\|**prone**]]`        | split across `strong`: no Reference                     | not matched (label regex)                                          |

The renderer and the server disagree in two cases, and the table case can't be written correctly at all: escaping it hides it from the server. Everything else works. The regex is not the problem: running it over two different representations is.

## Parsing options

### A. Regex over rendered children (today)

Cheap, but it depends on how react-markdown happens to split children, and it can't share a tree with the server. Its only fix would be to teach the server regex about `\|` and code spans, which is a second Markdown parser by hand. Rejected.

### B. remark plugin over mdast text nodes (recommended)

Write a plugin, `remarkReferences`, that calls `findAndReplace(tree, [[TOKEN_RE, toReferenceNode]])` with the existing regex. It turns matches into `{ type: "reference", refType, id, label }` nodes with `data.hName` set, so react-markdown renders them through its `components` map instead of `renderText`. `mdast-util-find-and-replace` 3.0.5 is maintained by syntax-tree, ships types and is already in the lockfile. It visits `text` nodes only, so `inlineCode` and `code` are skipped by construction. Its `ignore` option skips `link`. Escaped `\|` reaches it already unescaped, so table References work. remark-gfm's own autolink-literal extension uses this same pattern (`mdast-util-gfm-autolink-literal`).

- Server: `extractReferences(markdown)` parses with `unified().use(remarkParse).use(remarkGfm).use(remarkReferences)` and collects the nodes. `unresolved` and `cited` use it for Markdown fields. Plain-text fields (NPC equipment strings) keep `parseRuleMarkup`.
- Positions: the text node has a position. An offset inside it is exact unless an escape sits before the match. That is good enough for "jump to the warning", which nothing needs yet.
- Left as is: `\[[` still can't escape a Reference, and a label stays plain text. Both are documented behaviour already ("`<display>` … cannot contain `[`, `]`, or `|`").
- Cost: about 40 lines, plus `unified`, `remark-parse` and `remark-gfm` in `shared` (server side, no browser cost: the web app already ships them).

### C. Custom micromark extension

This is the only way to get real escaping (`\[[`) and exact positions. It costs a tokenizer state machine (`micromark-util-symbol`, `micromark-util-character`), an `mdast-util-from-markdown` extension, an `mdast-util-to-markdown` extension and a remark plugin, about 200 to 300 lines of an API known for being fiddly. **It does not fix tables:** GFM splits a row into cells on unescaped `|` before any inline parsing, code spans included (probe: ``| `a|b` |`` gives two cells). The GFM spec says so: "It is possible to include a pipe in a cell's content by escaping it, including inside other inline spans". Too much cost for two edge cases nobody asked for. Rejected.

### D. Existing wiki-link packages

- `remark-wiki-link` 2.0.1 (last published 2023-10), `micromark-extension-wiki-link` 0.0.4 (2022-05, no types) and `mdast-util-wiki-link` 0.1.2: built on `mdast-util-to-markdown` ^0.6, the pre-micromark-4 ecosystem, and they pull `@babel/runtime`. They model `[[Page Name:Alias]]` → `<a href>` permalinks, with no `type:id` and no resolver hook. Stale. Rejected.
- `@flowershow/remark-wiki-link` 4.2.0 (active, 2026-12): Obsidian semantics (permalinks, slugs via `github-slugger`, embeds), and it depends on `@flowershow/core`. It is the wrong model, and we would fight it to get `type:id` popovers. Rejected.

## Editing options

### CodeMirror 6

Mature, with frequent releases (`@codemirror/view` 6.44.5, published 2026-12-24) and its own types. It has what we need: `@codemirror/autocomplete` with custom sources (for `[[` and `@`), keymaps (Ctrl+B/I/K), decorations (to highlight References in the source), and `insertNewlineContinueMarkup`. That command continues lists and quotes and removes the marker on an empty item, which matches the canvas's Enter behaviour.

Bundle size, measured with esbuild 0.25 (minified, then gzip -9). Today the whole web app is 1,150 KB min / 325 KB gz.

| Setup                                            | min    | gz     |
| ------------------------------------------------ | ------ | ------ |
| view + state + commands + history                | 275 KB | 89 KB  |
| + `@lezer/markdown` GFM + autocomplete           | 348 KB | 113 KB |
| stock `@codemirror/lang-markdown` + autocomplete | 538 KB | 184 KB |

The stock `lang-markdown` statically imports `@codemirror/lang-html`, which brings `lang-css` and `lang-javascript` with it. Even the lean setup adds about 35% to the app unless it is lazy-loaded.

Other costs:

- **Testing:** jsdom has no layout (`getClientRects` and friends). CodeMirror tests must drive `EditorView.dispatch` rather than user-event typing, and the picker and slash-menu positions can't be checked in vitest.
- **Theming:** styles come from `EditorView.theme` (CSS-in-JS), so our Tailwind tokens must be mapped into it.
- **Spellcheck:** the French `lang`/`spellcheck` attributes go through `contentAttributes`, on a contenteditable.

Worth it for a code editor, not for this feature list.

### Other editors

- **Monaco** (`monaco-editor` 0.58): megabytes of code plus workers. Built for an IDE. Rejected.
- **WYSIWYG / hybrid editors:** Milkdown 7.27, MDXEditor 4.6, Tiptap 3.35 (ProseMirror). They break the map's "never WYSIWYG" rule, and they re-serialise the Markdown, which rewrites the hand-edited files. Rejected.

### Textarea + our helpers (recommended)

- The canvas draws exactly this: `<textarea id="se-text" lang="fr" spellcheck>` in monospace, with an `onKeyDown` that handles the slash menu and the picker, Enter continuation, and Ctrl+B/I/K.
- **Undo:** setting `value` directly wipes the native undo stack. `@github/markdown-toolbar-element` gets around this with `document.execCommand("insertText")` and falls back to `setRangeText` (`dist/index.js`, `insertText`). Copy the technique, not the package. Its actions are fixed (bold, header, quote, list, link…), with no table, act or reference, and it is a custom element. It weighs 26 KB min / 7.7 KB gz together with `@github/text-expander-element`.
- **Trigger detection:** `@github/text-expander-element` 2.9.4 handles `@`-style keys but brings its own menu element, styles and lifecycle. Finding `[[`, `@` or a leading `/` before the caret is a few lines of a pure function.
- **Caret position for the menus:** use a mirror div, the technique of `textarea-caret` (last published 2022). That is about 30 lines to own, or anchor the menu to the line box.
- **Everything else is free:** theme tokens apply as-is, native accessibility, native spellcheck and `lang`, user-event typing in jsdom, `fill`/`type` in Playwright.
- **Reconsider CodeMirror** if References should be highlighted inside the source, or if Scenario files grow large enough to make a textarea sluggish (unlikely at a few hundred lines).

## What to adopt, what stays ours

| Concern                                  | Decision                                                                                                 |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Reference grammar, regex, resolver       | ours, unchanged                                                                                          |
| Finding References in Markdown           | `mdast-util-find-and-replace` inside our `remarkReferences` plugin, shared by web and server             |
| Rendering                                | react-markdown + remark-gfm (kept), `reference` node mapped through `components` (replaces `renderText`) |
| Editor surface                           | native `<textarea>`                                                                                      |
| Toolbar, slash menu, picker, Enter, undo | ours: pure edit functions + one `MarkdownField` component                                                |
| Table rows                               | `\|` inside References, inserted by the editor and documented                                            |

## Sources

- Repo: `shared/src/rule-markup.ts`, `shared/src/references.ts`, `web/src/components/SafeMarkdown.tsx`, `RuleMarkupText.tsx`, `ScenarioText.tsx`, `server/src/scenario-scanner.ts`, `server/src/rules-scanner.ts`, `docs/rules-and-markup.md`; GM Screen v2 canvas (`docs/agents/design.md`), Scenario editor and sample Scenario.
- GFM spec, tables extension (escaped pipes, "including inside other inline spans"): https://github.github.com/gfm/#tables-extension-
- micromark extension API: https://github.com/micromark/micromark#extending-markdown
- mdast-util-find-and-replace: https://github.com/syntax-tree/mdast-util-find-and-replace
- mdast-util-gfm-autolink-literal (same pattern): https://github.com/syntax-tree/mdast-util-gfm-autolink-literal
- react-markdown `components` and plugins: https://github.com/remarkjs/react-markdown
- remark-wiki-link: https://github.com/landakram/remark-wiki-link ; micromark-extension-wiki-link: https://github.com/landakram/micromark-extension-wiki-link
- @flowershow/remark-wiki-link: https://github.com/flowershow/flowershow
- CodeMirror 6 reference (autocomplete, decorations, `insertNewlineContinueMarkup`): https://codemirror.net/docs/ref/ ; lang-markdown: https://github.com/codemirror/lang-markdown
- @github/markdown-toolbar-element: https://github.com/github/markdown-toolbar-element ; @github/text-expander-element: https://github.com/github/text-expander-element
- textarea-caret: https://github.com/component/textarea-caret-position
- Versions and publish dates: `npm view <pkg> version time.modified types` on 2026-12-24. Sizes: esbuild bundles in a scratch dir, and `vite build` of `web/` at `bc614e0`.
