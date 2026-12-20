# Official game content ships in the code; the data folder only adds Custom content

The **Official** Genesys content (Skills, talents, qualities, states and the critical injury table from the Core Rulebook, Expanded Player's Guide, Realms of Terrinoth, Lesser Evils and Shadow of the Beanstalk, plus the talents of the fan compilation Genesys Talents Expanded) is a finite set, so it lives in `shared/` with the books' own text, French and English, instead of in DATA_DIR. Before, each DATA_DIR had to rebuild that content by hand: whoever cloned the project got an empty screen, and every copy drifted (unverified French names, fixes that never spread). DATA_DIR now holds only **Custom** content, in **Common**: `skills.json`, `talents/*.json`, `rules/states.json` and `rules/qualities.json`. The critical injury table is Official only. A Custom entry that reuses an Official id is dropped with the duplicate warning of its kind; it never overrides.

## Considered options

- **Official content as data in Common** (what ADR 0003 did for Skills, and the rules and talents docs did for the rest): editable without a release, but it ships nothing, makes every game master copy the books, and leaves gaps to a coverage report instead of `typecheck` and tests.
- **Official Skills in the code, descriptions in a Common data file**: kept long rules text out of the repo, but split one Skill across two places.
- **Our own summaries instead of the books' text**: would let the repo be opened, but the game master wants the official wording at the table.
- **Each World chooses its books, or a filter by book**: all books form one Official category; nothing showed the noise was worth it.
- **Custom content in a World**: Custom Skills and talents so far serve every World, so they live in Common only.

## Consequences

- The repo holds copyrighted Genesys text verbatim: it must stay private. Opening it means rewriting every Official description first.
- Each text is verbatim in every language the game master owns an edition of, and our own translation in the other: today English and French for the Core Rulebook, French only for Realms of Terrinoth and Lesser Evils, English only for the Expanded Player's Guide and Shadow of the Beanstalk. A talent of an own book that is missing in English may take its English from the fan compilation Talents Expanded, its `source` still naming the original book. The compilation's other talents (the ones no book above has) are Official too: they form one more Official book, `talents-expanded` ("Genesys Talents Expanded", same label in French and English), and their text is the compilation's English with a French translation of our own. This reverses the earlier rule that Talents Expanded was only a text source, and the five books are no longer the exhaustive list of Official books: the closed list now has six (`OFFICIAL_BOOKS`). Surfeur des tempêtes stays a Custom talent. A test requires French and English on every Official entry, so the translation coverage report lists only Custom content.
- Agents read the books from the PDF folder listed in `docs/agents/rulebooks.md`, outside the repo.
- Every Official entry keeps its `source` book, shown on its card or popover, never filtered on. The Talents Page keeps its Official / Custom Origin filter and its `Custom` badge.
- The server merges Official and Custom content and serves both through `/api/skills`, `/api/talents` and `/api/rules`; NPC checks such as `unknownSkillId` resolve against the merged lists.
- **Skills** become **Rules**: citable with `[[skills:<id>]]`, shown in the Rules drawer and in popovers, with a description.
- The talents' `custom/` subfolder and `common/rules/critical-injuries.json` go away. The real DATA_DIR is migrated once, with no compatibility path: its current files seed the code, and any Official entry left in Common is ignored with a duplicate warning until removed by hand.
