# DM Display

A screen the game master keeps open at the table while running a Genesys session: scenario, combat, NPCs, talents, illustrations, rules and music, in one place.

## Language

### Shell

**GM screen**:
The whole application as the game master sees it: a header with the **Page** tabs and the tools that work on every **Page**.
_Avoid_: App, dashboard

**Page**:
One of the five top-level views of the **GM screen**, labelled in each **Language**: Scénario / Scenario, Combat / Combat, PNJ / NPCs, Talents / Talents and Illustrations / Illustrations. Each one keeps its own state while another **Page** is shown.
_Avoid_: Screen, tab, view

**Overlay**:
Something that opens on top of the **Pages** and closes with `Escape`, such as a drawer, a popover or a zoomed portrait.
_Avoid_: Modal, popup

**Filter bar**:
The row at the top of every list (a **Page**, the rules drawer, the track list) that narrows what it shows: a title, a search, the filters that list offers, `Effacer` / `Clear`, and how many items are shown out of how many. Its filters are forgotten on reload.
_Avoid_: Toolbar, filter row, search bar

**Language**:
French or English: the language the **GM screen** is shown in, chosen by the game master for the whole screen at once.
_Avoid_: Locale, lang

### Translation

**Source language**:
The language game data is written in first: French. Text with no **Translation** is shown in the **Source language** whatever the **Language**.
_Avoid_: Default language, original language

**Translation**:
The text of a piece of game data in the other **Language**, written next to its **Source language** text. It is optional: a missing one is reported, never an error.
_Avoid_: Localization, i18n

**Toast**:
A short message shown briefly at the bottom of the **GM screen**, after the game master does something.
_Avoid_: Notification, snackbar, flash

**Name generator**:
The `Noms` drawer: the game master picks a type (Humain, Elfe, Nain, Démon, Ange, Divinité, Robot or Animal) and a gender, and gets ten invented names. Its names are the same in every **World** and are never translated; only its labels, and a Deity's epithets, follow the **Language**.
_Avoid_: Name picker, random names

### Game

**World**:
A campaign setting that groups NPCs, a **Scenario**, **Illustrations** and music. Selecting a **World** scopes every **Page** to it.
_Avoid_: Setting, campaign, universe

**Common**:
What every **World** shares: the **Custom** Skills, talents and **Rules**, and the music and **Illustrations** that belong to no single **World**.
_Avoid_: Global, shared, library

**Official**:
Game content from a published Genesys book (Core Rulebook, Expanded Player's Guide, Realms of Terrinoth, Lesser Evils, Shadow of the Beanstalk) or from the fan compilation Genesys Talents Expanded (its talents, counted as one more book), with the source's own text, shipped with the **GM screen** and available in every **World**. All books form one category.
_Avoid_: Core, built-in, standard

**Custom**:
Game content the game master adds in **Common**, beside the **Official** content; it never replaces an **Official** entry.
_Avoid_: Homebrew, extra, user-defined

**Scenario**:
The game master's notes for one **World**, in a single Markdown file shown on the Scénario **Page**. A **World** has at most one. It can cite the **World**'s NPCs with `[[npcs:<stem>]]` and any **Illustration** with `[[illustrations:<id>]]`; the Page lists what it cites in its **References column**.
_Avoid_: Adventure, module, notes

**References column**:
The column beside a **Scenario** on the Scénario **Page**. It lists the NPCs (PNJ) then the **Illustrations** the **Scenario** cites, each in order of first mention; an NPC expands in place into its sheet with **Au combat**. It is hidden when the **Scenario** cites nothing, and below 1200px it opens as a drawer. Not to be confused with a **Reference**, the citation inside the text.
_Avoid_: Sidebar, free column

**Illustration**:
A picture the game master has catalogued for a **World** or for **Common**, with a title and a category, shown on the Illustrations **Page** and citable from a **Scenario**. An NPC's portrait is only an image file, not an **Illustration**, unless it is catalogued too.
_Avoid_: Image, asset, picture

**Skill**:
A Genesys skill (Melee (Light), Vigilance, Arcana…) with its name, characteristic and description, either **Official** or **Custom**, and referred to everywhere else. It is also a **Rule**.
_Avoid_: Term, keyword

**NPC sheet**:
The full stat block of one NPC, shown the same way wherever the NPC appears: on the PNJ **Page**, for a **Combatant** on the Combat **Page**, and in a **Scenario**'s references.
_Avoid_: Stat block, details, profile

**Combatant**:
One copy of an NPC, or one **Minion group**, taking part in the current fight on the Combat **Page**.
_Avoid_: Fighter, participant

**Minion group**:
Several copies of a minion NPC that act as one **Combatant**: one **Token**, one **Initiative slot** per **Round**, and wounds shared by the whole group. Its size is set when it joins the fight.
_Avoid_: Squad, pack, minion (for the whole group)

**Condition**:
A lasting effect from the rules, such as Staggered or Prone, marked on a **Combatant** until the game master removes it. On a **Minion group** it affects every member.
_Avoid_: State, status, effect

**Critical Injury**:
A result of the critical injury table, kept on a **Combatant** until it is healed. Each one not yet healed makes the next one worse.
_Avoid_: Crit, critical hit, wound

**Token**:
The coloured, numbered disc that identifies a **Combatant** for the whole fight; its number is never reused within the fight.
_Avoid_: Badge, marker, ID

**Initiative slot**:
A place in the turn order that belongs to a side, PCs or NPCs, never to a **Combatant**. In each **Round**, any **Combatant** of that side that hasn't acted yet may fill it.
_Avoid_: Turn, initiative entry

**Round**:
One pass through every **Initiative slot**, in order.
_Avoid_: Turn

### Rules

**Rule**:
An entry of the game's rules reference: a state (such as Staggered), an item quality (such as Pierce) or a **Skill**, either **Official** or **Custom**. The set of kinds is fixed; the game master doesn't add new ones.
_Avoid_: Rule type, keyword

**Critical injury**:
A lasting effect a character suffers when a hit triggers a critical, read from the **Official** d100 table (it cannot be extended), with +10 to the roll for each **Critical injury** the character already has.
_Avoid_: Crit, wound

**Reference**:
A citation inside game text of a **Rule**, a talent, an NPC or an **Illustration**, shown as a link; on a **Rule** or a talent it opens a popover, which can itself hold **References**.
_Avoid_: Mention, link, markup

**Popover**:
The card a **Reference** to a **Rule** or a talent opens. It is _pinned_ by a click, which keeps it open until it is closed by `×`, by Escape, or when the Page or drawer changes; an unpinned one closes when the pointer leaves it.
_Avoid_: Tooltip

**Go-to link**:
The link at the foot of a **Popover** that closes every popover and opens the Rule in the Rules drawer, or the talent on the Talents Page, with its name searched and its card **highlighted**.
_Avoid_: Deep link

**Highlight**:
The accent border and first place a **Go-to link** gives its target. It is part of the search state: editing the search or changing a chip or filter drops it.
