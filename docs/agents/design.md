# UI design

The **Genesys GM Screen Design** canvas is the source of truth for the app's UI. This file only says where it is and how to use it: never copy design content here.

- Canvas (private to the owner): https://claude.ai/artifact/Mb3WmiypBbruMMfk7Je8Vz
- Page to follow: `GM Screen v2`.

## Reading it

Read it with the `claude-artifacts` tools, not a web fetch: `list_files` on the canvas link lists its files (`project/compat.json` holds the page list), then `read_file` reads `project/GM Screen v2.dc.html` and the design system files under `project/_ds/`. Read it again at the start of each story: it changes.

The page file is ~200 KB: a plain read returns it in pages you cannot search. Save it locally instead (`read_file` with `paths: ["project/GM Screen v2.dc.html"]`, which writes a copy and prints its path), then `grep -n` that copy for the component's French label or text key (e.g. `Effacer`) and read only the surrounding lines. Compare a screenshot against those lines, never against your own baseline.

## Updating it

The canvas follows the decisions: it changes before the code, never after.

- A planning ticket whose decision changes the screen edits the canvas before it closes, and its resolution comment lists what changed on the page.
- A story that finds the design must change stops. The change is decided and applied to the canvas first; the story then builds against it and its PR links the change.

To edit, follow the instructions the Artifact tool returns when it reads the canvas: read the page again just before editing (the owner also edits it in the browser), change only files under `project/` (`GM Screen v2.dc.html`, or a shared file only when every page should change), and publish them back to the canvas link in one call. Edit `GM Screen v2` in place: the canvas keeps its own version history.
