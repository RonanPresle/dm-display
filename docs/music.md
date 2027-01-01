# Background Music (`music.json`)

Background music tracks are defined in JSON files in `<DATA_DIR>/common/` and each World folder (kept out of git) and served by `GET /api/music`. They power the persistent bottom YouTube player bar.

## File locations

```text
<DATA_DIR>/
  common/
    music.json
  worlds/
    <world>/
      music.json
```

- `<DATA_DIR>/common/music.json` defines **Common** tracks (`world: null`), available regardless of the selected world.
- `<DATA_DIR>/worlds/<world>/music.json` defines **world-scoped** tracks, shown when that world or **All worlds** is selected.
- Only regular files are read (symlinks and directories emit a warning).
- Missing `music.json` files are valid and produce no warnings.
- Each folder under `worlds/` is a World; hidden folders (name starting with `.`) are skipped.
- `common/` and each `worlds/<world>/` also hold an `images/` folder for image files such as NPC portraits; the [README](../README.md#data-folder-layout) shows the full tree.

## JSON schema

Each `music.json` file is an object with an optional `$schema` and an `entries` array of track objects matching `musicEntrySchema`. The generated `schemas/music.schema.json` describes it (see the [README](../README.md#json-schemas-of-data-files)); the app ignores `$schema`. A file that is a top-level array, the format before this one, is rejected with its own warning (`catalogFileIsArray`).

| Field   | Required | Rules                                                      |
| ------- | -------- | ---------------------------------------------------------- |
| `title` | Yes      | Trimmed, non-empty string displayed in the player and list |
| `url`   | Yes      | YouTube single-video URL or bare 11-character video ID     |

### Track ids

The server gives each track an id built from its World and video: `<world>/<videoId>` (`<videoId>` alone after the slash for Common, e.g. `/VIDEO_ID_01`). Inserting or reordering entries does not change the ids of the others, so the selected track stays selected after a Refresh. When one file lists the same video more than once, later entries get `~2`, `~3`... in file order. Ids never collide between Common and Worlds.

### Accepted `url` forms

The server normalizes every `url` to its 11-character YouTube video ID (`[A-Za-z0-9_-]{11}`) and rejects any other host, scheme, or format:

- Bare video ID: `VIDEO_ID_01`
- Watch URL (`youtube.com`, `www.youtube.com`, `m.youtube.com`, `music.youtube.com`, `http:` or `https:`): `https://www.youtube.com/watch?v=VIDEO_ID_01`
- Short URL: `https://youtu.be/VIDEO_ID_01`
- Embed URL: `https://www.youtube.com/embed/VIDEO_ID_01`
- Shorts URL: `https://www.youtube.com/shorts/VIDEO_ID_01`

YouTube playlists and non-YouTube URLs are rejected.

### Example: `<DATA_DIR>/common/music.json`

```json
{
  "$schema": "../../dm-display/schemas/music.schema.json",
  "entries": [
    {
      "title": "Tavern Ambience",
      "url": "https://www.youtube.com/watch?v=VIDEO_ID_01"
    },
    {
      "title": "Dungeon Crawl",
      "url": "https://youtu.be/VIDEO_ID_02"
    },
    {
      "title": "Boss Battle",
      "url": "VIDEO_ID_03"
    }
  ]
}
```

## Reading and replacing a list

A scope's whole list is one resource, in the shape of its file: `GET` and `PUT /api/common/music` and `/api/worlds/{world}/music`.

- The body is `{ "entries": [{ "title", "url" }] }`; `GET` and a successful `PUT` answer `{ "music": { "entries" }, "warnings" }` with an `ETag` of the file's bytes. `GET` answers `404` for a scope with no `music.json`.
- A `PUT` sends `If-Match` to replace the file, or `If-None-Match: *` to create it. It writes the tracks in the order sent, as canonical JSON, keeping `$schema`. Each `url` stays as written. An entry sent as `GET` gave it stays in the file as it was, unknown keys and spacing included; only a changed or new entry is written afresh.
- A link that is not a recognised YouTube video is refused (`400`, `invalidYoutubeUrl`), and nothing is written.
- `GET` leaves out an invalid entry and warns about it, so a `PUT` over a file that holds one is refused (`409`, `invalidEntries`), and nothing is written: it would erase that entry.

## Editing on the GM screen

The track list of the music bar offers **+ New track** and an **Edit** button on each track, which also removes it. The editor takes a title, a YouTube link and a scope (a World or Global, for Common). Every change saves the scope's whole list; changing the scope writes the target list first, then removes the track from the old one. There is no reordering on screen: edit `music.json` for that.

A scope whose `music.json` has warnings is read-only on screen, because saving the list would erase the invalid entries; the server refuses such a save too. Fix the file by hand, then **Refresh**.

A track list is always saved whole: the file is rewritten as canonical JSON (2-space indent, trailing newline) with the list as sent, and a removed track is not kept in `.trash/`. The screen may rewrite it at any time.

## Validation, warnings, and Refresh

- Invalid JSON, a top-level array, a missing `entries` list, or unreadable files emit a non-blocking warning (`common/music.json` or `worlds/<world>/music.json`) without blocking other scopes.
- Individual invalid entries are skipped with a warning naming the field from the entry index (e.g. `entries.3.url`) while valid sibling entries still load.
- Click **Refresh** in the top bar after editing `music.json` to reload tracks without restarting the server.
