---
name: rpg-chatgpt-image-prompt
description: Interactively craft a ready-to-paste ChatGPT image prompt for RPG NPC portraits, locations, scenes, items, or maps, optionally reading visual context from a dm-display world in DATA_DIR. Use when designing, generating, or refining an image prompt for a tabletop RPG campaign.
---

# RPG ChatGPT Image Prompt

Interactively craft a single copy-pasteable ChatGPT image prompt for an RPG portrait, location, scene, item, or map. This skill is strictly **read-only** and **prompt-only**.

## Language rules

- Run the interactive Q&A in **French by default** (match the user's language if they write in another language).
- Write the final ChatGPT image prompt in **English by default** (even when the Q&A is in French), unless the user explicitly asks for French or another language.

## 1. Optional read-only world/NPC context

Do **not** require `DATA_DIR` when the user wants a standalone prompt without referencing a campaign world or NPC.

Only when the user names a world or NPC (or asks to match a campaign's visual tone):

1. Use the `DATA_DIR` environment variable; when it is unset or empty, read `DATA_DIR` from the repository `.env` file.
2. Verify the resolved path exists and is a readable directory. If `DATA_DIR` is unset, empty, or unreadable, ask the user for the path instead of guessing (or continue standalone if they prefer).
3. Enforce the same safe-segment rules as `server/src/storage/paths.ts` on both the `<world>` directory name and any NPC `<slug>`:
   - Must be non-empty, must not start with `.`, and must not contain `..`, `/`, `\`, or `\0`.
   - Verify target directories and files with `lstat` (regular directory/file, not a symlink) and ensure resolved paths stay within `<DATA_DIR>`.
4. Read `<DATA_DIR>/worlds/<world>/scenario.md` and/or `<DATA_DIR>/worlds/<world>/npcs/<slug>.json` strictly **read-only** to extract visual and tone cues (setting, mood, appearance, attire, weapons, gear, notes). If a requested file is missing, mention it briefly and proceed with user input.

## 2. Interactive Q&A

Keep the Q&A concise and lightweight: skip anything already provided by the user or inferred from world/NPC context, and propose sensible defaults so the user can confirm or tweak quickly.

Clarify as needed:

1. **Subject type**: portrait (NPC/PC), location, scene, item, or map.
2. **Subject details**: appearance, expression, pose or action, attire/gear, and key focal elements.
3. **Visual tone & setting**: genre, art style (e.g., painterly fantasy, gritty noir, vintage cartography), color palette, and mood (drawing on `scenario.md` or NPC JSON when read).
4. **Framing, lighting & aspect ratio**: composition (bust portrait, wide establishing shot, top-down map, isolated object), lighting/atmosphere, and orientation (square, portrait, landscape).
5. **Constraints & exclusions**: no text, labels, watermarks, or borders (unless a labeled map is explicitly requested), player-safe framing without GM spoilers, and any elements to avoid.

## 3. Final prompt output & non-mutation rules

Once the user confirms the direction (or provides enough detail to finalize immediately):

- Output **copy-pasteable ChatGPT image prompt text only**: a single cohesive, ready-to-paste prompt block in English (or the explicitly requested language).
- Include **no** surrounding preamble, explanation, commentary, filename/path boilerplate, or save instructions in the final response.
- **Never** suggest or attach file paths or filenames (e.g., `images/<slug>.png`).
- **Never** edit NPC JSON files, modify `scenario.md`, or write any files to disk.
- The one exception to the no-commentary rule: after the prompt block, end the turn with one short line suggesting `rpg-add-illustration` to catalogue the image after the user has generated and downloaded it (this is a suggestion only: do not run it, and still give no file path or filename).
