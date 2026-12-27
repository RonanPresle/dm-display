# DATA_DIR holds only `common/` and `worlds/`

DATA_DIR has two folders: `common/` for what every **World** shares (the **Custom** `skills.json`, `talents.json` and `rules/` of ADR 0005, `music.json`, `illustrations.json`, `images/`) and `worlds/`, which holds only **World** folders, each with the same fixed layout (`scenario.md`, `npcs/`, `music.json`, `illustrations.json`, `images/`). The server reads only this layout. Before, **World** folders sat next to reserved names (`rules`, `talents`, a global `music.json`) at the root, so every scanner had to skip those names, and a **World** could not use one of them as its name. With `common/` mirroring a **World**'s music and images, the code handles both as one kind of scope.

## Considered options

- **Keep the flat root with reserved names**: no data to move, but every scanner keeps a skip list and the tree mixes **Worlds** with shared data.
- **Read both layouts for a while**: the only client is this app and the only data is the game master's own folder, so a one-off move is cheaper than a compatibility path.

## Consequences

- Existing data must be moved once by hand (a checklist ships with the layout story), and the `rpg-*` skills that write files follow the new tree.
- Hidden folders (name starting with `.`) under `worlds/` are skipped: they are never **Worlds**.
- Image subfolders are free: an **Illustration**'s category comes from `illustrations.json`, never from its folder.

## Amendment: the GM screen writes these files

Decided for editing from the **GM screen** ([#500](https://github.com/RonanPresle/dm-display/issues/500)); it takes effect with that work.

- **Custom** content stays in one catalog file per type (`skills.json`, `talents.json`, `rules/states.json`, `rules/qualities.json`, `illustrations.json`) and is not split into one file per object. One file per object would make each write simpler (one file per ETag, a delete as one rename), but it multiplies the files to read on a synced drive (about 8 ms per file on `/mnt/c`), and a later move to a database would replace either layout. The `talents/` folder becomes a single `common/talents.json`, like `skills.json`.
- Deleted content goes to a hidden `.trash/` folder at the root of DATA_DIR, mirroring each original path: a deleted NPC file is moved there, and a deleted catalog entry is appended to the catalog at the same path under `.trash/`. Ids found in `.trash/` count as taken, so names never collide and no timestamp is needed.
- Hidden folders (name starting with `.`) at the root of DATA_DIR are skipped too, like those under `worlds/`.
