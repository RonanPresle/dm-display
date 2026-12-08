# DM Display

A screen the game master keeps open at the table while running a Genesys session: scenario, combat, NPCs, talents, images, rules and music, in one place.

## Language

### Shell

**GM screen**:
The whole application as the game master sees it: a header with the **Page** tabs and the tools that work on every **Page**.
_Avoid_: App, dashboard

**Page**:
One of the five top-level views of the **GM screen**: Scénario, Combat, PNJ, Talents and Images. Each one keeps its own state while another **Page** is shown.
_Avoid_: Screen, tab, view

**Overlay**:
Something that opens on top of the **Pages** and closes with `Escape`, such as a drawer, a popover or a zoomed portrait.
_Avoid_: Modal, popup

**Toast**:
A short message shown briefly at the bottom of the **GM screen**, after the game master does something.
_Avoid_: Notification, snackbar, flash

### Game

**World**:
A campaign setting that groups NPCs, scenarios, images and music. Selecting a **World** scopes every **Page** to it.
_Avoid_: Setting, campaign, universe

**Common**:
What every **World** shares: rules, talents, and the music and images that belong to no single **World**.
_Avoid_: Global, shared, library

**Combatant**:
One copy of an NPC taking part in the current fight on the Combat **Page**.
_Avoid_: Fighter, participant
