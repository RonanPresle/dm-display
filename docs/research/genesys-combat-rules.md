# Genesys combat rules: findings for the GM Screen combat page

Research for issue #249. Question: do the GM Screen v2 canvas combat mechanics (incapacitation, minions, Critical Injury roll and table, structured initiative) match the official Genesys rules?

## Sources

| Id | Source | Trust |
| --- | --- | --- |
| S1 | *Genesys: Maw of Abraxas*, Edge Studio free adventure, chapter "The Rules" (pp. 8-12). Designed by Sam Gregor-Stewart (Genesys lead designer). It abridges the Core Rulebook and says so ("abridged version of Tables I.6-2 and I.6-3 on page 104 of the Genesys Core Rulebook"). <https://cdn.svc.asmodee.net/production-edge/uploads/freebies/genesys/maw-of-abraxas_edge-studio.pdf> | Official (primary) |
| S2 | *Genesys FAQ and Errata*, FFG, FAQ v1.1 / errata v1.0. Original URL (now dead): <https://images-cdn.fantasyflightgames.com/filer_public/36/48/364883c8-3f06-4821-9126-f50e4bec36c9/genesys_faq_and_errata_v11.pdf>; read via the Wayback Machine copy of that URL. | Official (primary) |
| S3 | GeorgeThatcher, *Genesys Cheat Sheet* (GM Binder), transcribes the Core Rulebook with page references (GCB p. 112 wounds/crits, p. 115 crit table). <https://www.gmbinder.com/share/-MwdYrOTVBNZ2SfX73GF> | Fan transcription |
| S4 | Unbound-Legends *RPG-Web-Character-Creator* (Genesys character app), `packages/emporium/src/redux/selectors/criticals.tsx`: full Core Rulebook crit table text. <https://github.com/Unbound-Legends/RPG-Web-Character-Creator/blob/master/packages/emporium/src/redux/selectors/criticals.tsx> | Fan transcription |
| S5 | *Genesys Combat Summary* (tekeli.li). <https://www.tekeli.li/firefly-genesys/combat.html> | Fan summary |
| S6 | FFG forum archive, "Minion Deaths and the Hp pool". <https://ffg-forum-archive.entropicdreams.com/topic/295125-minion-deaths-and-the-hp-pool> | Community, low |

The Genesys Core Rulebook itself was not read directly: no licit online copy exists. Core Rulebook facts below come from the official abridgement (S1), the official FAQ (S2), and two independent fan transcriptions (S3, S4) that agree with each other. Where they disagree, the finding is marked **Uncertain**.

## 1. Incapacitation

- **Wounds: strictly greater than the threshold.** "When a PC suffers a number of wounds greater than their wound threshold, they are incapacitated until their wounds are reduced to or below their wound threshold … They also immediately suffer one Critical Injury." (S1 p. 10; same in S3 citing GCB p. 112, and S5.) Wounds equal to the threshold do not incapacitate.
- **Strain: strictly greater than the threshold.** "When a character suffers strain greater than their strain threshold, they become incapacitated until their strain is reduced so that it no longer exceeds their strain threshold." (S1 p. 10; S3.)
- **NPCs without a strain threshold.** "When NPCs suffer strain damage, they apply it as wounds (after reducing the strain damage by their soak value) unless they have been given a strain threshold." (S1 p. 10.)
- **Rivals** "operate under the same rules as PCs, except they have no strain threshold. Whenever they are dealt strain, they suffer an equal number of wounds instead. Exceeding their wound threshold may kill or incapacitate them, as the narrative requires." (S1 p. 11.)
- **Nemeses** "follow the same rules as PCs do, including the rules regarding strain." (S1 p. 11.)
- **Minions:** "Anything that normally inflicts strain inflicts wounds on a minion instead. Minions cannot voluntarily suffer strain." (S1 p. 11.)
- **Uncertain:** whether an NPC (rival, nemesis) also suffers the automatic Critical Injury on exceeding its wound threshold. S1 states it for PCs only; for rivals the outcome is narrative (dead or out). Nothing found says NPCs roll it.

**Design check:** the canvas `incap = c.wounds > c.wt || (c.st !== undefined && c.strain > c.st)` matches the rule (strictly greater). Missing: for rivals and minions (no `st`), strain must be added to wounds instead of being tracked separately.

## 2. Minion groups

All from S1 p. 11 unless noted:

- **One adversary, one card.** "When operating as a group, minions are treated as a single adversary. The group uses one Initiative slot, combines its members' wound thresholds into a single pool, and performs one action and one maneuver on its turn."
- **Attacks hit the group.** "Anyone attacking a minion group attacks the group as a whole, and the minion group applies soak equal to an individual minion's soak value once against a hit."
- **Members drop as the pool fills.** "When the minion group sustains damage equal to an individual minion's wound threshold, one minion is defeated and the group's size decreases by one." So a group of 4 minions with wound threshold 5 has a pool of 20 and loses one member per 5 wounds.
  - **Uncertain (equal vs exceeds):** S1 says "equal to". A forum poster (S6) says the Core Rulebook wording is "exceeds". S1's own Critical Injury rule ("one minion's worth of wounds plus one") only makes sense under "exceeds". Pick one rule and note it; the gap is one wound per minion.
- **Critical Injuries on minions:** "If a group of minions suffers a Critical Injury, it suffers one minion's worth of wounds plus one (so that one of the minions in the group is incapacitated)." There is no d100 roll and no crit table result for minions.
- **Skills scale with group size.** "Individual minions do not have ranks in skills. They instead possess 'group only' skill ranks. A minion group counts the number of additional minions after the first as the number of ranks in each of its listed skills (so a group of four minions making a Ranged check would count as having three ranks in the Ranged skill)." Unlisted skills are untrained.
- **Multi-target effects (official FAQ, S2 p. 1).** "Minions are still individual characters, albeit ones that operate as a group for ease of use." A Blast-type effect hits each minion; each one reduces the damage by its soak, and "the remainder is applied against the group's combined wound threshold". A condition (staggered, disoriented) applied to one minion "affects the group as a whole".

**Design check:** treating each minion as an individual combatant with its own wound tracker and crit list is wrong. The rules model a minion group as one combatant: one card, one initiative slot, a pooled wound track (members × wound threshold), a live member count derived from wounds, skill ranks = members − 1, and a "Critical Injury" button that adds one minion's threshold + 1 wounds instead of rolling.

## 3. Critical Injuries

- **Roll:** d100 on the Critical Injury Result table (GCB Table I.6-10, p. 115 per S3). "Each Critical Injury a character suffers from adds +10 to any subsequent Critical Injury roll." (S1 p. 10.) S5: "+10 for each un-healed Critical Injury you've already suffered, even if the other effects have worn off." Healed crits stop counting.
- **Vicious:** adds 10 × its rating to the Critical Injury roll (S3, citing GCB item qualities). The official errata (S2 p. 4, page 231) confirms Vicious is an effect "that applies to the results of Critical Injuries" (it does not apply to vehicle Critical Hits).
- **Trigger:** a crit is inflicted by spending Advantage/Triumph on a successful attack that deals damage past soak (cost = the weapon's Crit rating), or automatically when a PC exceeds its wound threshold (S1 pp. 10-11).

### Table comparison (canvas `CRITS` / `CRITS_EN` vs Core Rulebook per S3 + S4)

**Ranges, names and severities all match** the Core Rulebook: 30 rows of 5 (131-140 and 141-150 are 10 wide), Easy 01-40, Average 41-90, Hard 91-125, Daunting 126-150, Dead 151+ with no severity.

Do not use S1's table as a reference: it is an abridged 14-row version with different ranges (01-10 Slowed Down … 136-150 The End is Nigh).

Effect-text discrepancies:

| Range | Result | Canvas says | Core Rulebook (S3, S4) |
| --- | --- | --- | --- |
| 46-90 | Head Ringer, Fearsome Wound, Agonizing Wound, Slightly Dazed, Scattered Senses, Hamstrung, Winded, Compromised | "until the end of the encounter" | "until this Critical Injury is healed". Confirmed by the official S1 text for Hamstrung, Winded, Compromised. The canvas uses the Star Wars (Edge of the Empire) wording. |
| 91-95 | At the Brink | 2 strain per action "until the end of the encounter" | 2 strain per action "until this Critical Injury is healed". **Uncertain:** S1's abridged table says 1 strain; S3 and S4 say 2. |
| 101-105 | Maimed | limb lost; +1 difficulty to checks that used it | limb permanently lost; unless replaced by a prosthetic, the target "cannot perform actions that would require the use of that limb. All other actions gain [1 Setback] until this Critical Injury is healed." |
| 106-110, 126-130 | Horrific Injury, Gruesome Injury | characteristic "chosen with a d10" | d10 mapping: 1-3 Brawn, 4-6 Agility, 7 Intellect, 8 Cunning, 9 Presence, 10 Willpower. Gruesome lowers it "to a minimum of 1". |
| 116-120 | Blinded | +2 difficulty, +3 for Perception and Vigilance | **upgrade** the difficulty twice, and three times for Perception and Vigilance (an upgrade, not an added difficulty die), until healed. |
| 121-125 | Knocked Senseless | staggered "until the end of the encounter" | staggered "until this Critical Injury is healed". |
| 131-140 | Bleeding Out | matches | adds: if the extra roll gives Bleeding Out again, roll again. |
| 76-80 | Overpowered | free attack with the same pool | the attacker may attack again "as an incidental, using the exact same pool". Same meaning. |

Code check: the canvas computes `1 + floor(random*100) + 10 * c.crits.length`. That matches the base rule, provided healed crits are removed from `c.crits`. It has no Vicious input, and it rolls for minions, which should never roll.

## 4. Structured initiative

From S1 pp. 8-9:

- **Slots:** each PC and NPC makes a Simple Cool check (prepared) or Vigilance check (surprised). Rank the results by successes, then by advantages, with PCs first if still tied. "Each result creates a slot for a character action."
- **Filling a PC slot:** "the players agree on one player character to fill the slot from among the PCs who have not yet acted that round."
- **Filling an NPC slot:** "the GM chooses one NPC who has not yet acted that round to fill the slot." **Any** NPC that has not acted this round may take any NPC slot; the slot is not tied to whoever rolled it.
- **Minion groups** roll and act as one NPC in one slot (S1 p. 11).
- **Rounds:** "Each round begins at the top of the Initiative order … Once all the PCs and NPCs have taken their turns, the round ends and a new one begins." The slot order is kept from round to round (S5: "with the same initiative slot order as before").
- **New combatants mid-fight:** not covered by any official source found. Community practice (FFG forum, Force and Destiny thread) is that newcomers roll initiative when they arrive and add slots for their side. The same goes for removing slots when combatants drop: no official rule found (house rules vary). **Uncertain:** treat both as GM-adjustable.

**Design check:** the canvas slot model fits the rules: a list of PC/NPC slots with editable labels, "Next" moves through the slots and wraps to round + 1, and slots can be added or removed. A slot label naming one NPC ("Capitaine", "Gardes") is only a convenience; the rules let the GM pick any NPC that has not acted. Two possible gaps: tracking who has acted this round, and inserting a newcomer's slot at its rolled position instead of only at the end.
