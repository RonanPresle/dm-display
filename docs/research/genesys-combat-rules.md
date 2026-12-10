# Genesys combat rules: findings for the GM Screen combat page

Research for issue #249. Question: do the GM Screen v2 canvas combat mechanics (incapacitation, minions, Critical Injury roll and table, structured initiative) match the official Genesys rules?

## Sources

| Id  | Source                                                                                                                                                                                                                           | Trust               |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| CRB | _Genesys Core Rulebook_ (Fantasy Flight Games), read directly. Page numbers are the printed book pages (PDF page − 1 in the bookmarked PDF).                                                                                     | Official (primary)  |
| S1  | _Genesys: Maw of Abraxas_, Edge Studio free adventure, chapter "The Rules" (pp. 8-12). An official abridgement of the CRB. <https://cdn.svc.asmodee.net/production-edge/uploads/freebies/genesys/maw-of-abraxas_edge-studio.pdf> | Official (abridged) |
| S2  | _Genesys FAQ and Errata_, FFG, FAQ v1.1 / errata v1.0, read via the Wayback Machine copy of <https://images-cdn.fantasyflightgames.com/filer_public/36/48/364883c8-3f06-4821-9126-f50e4bec36c9/genesys_faq_and_errata_v11.pdf>.  | Official (primary)  |

The first version of this note relied on S1, S2 and fan transcriptions (GM Binder cheat sheet, the Unbound-Legends character app, tekeli.li, an FFG forum thread). Every claim has now been checked against the CRB; the fan sources are no longer needed and are dropped. Where S1 (abridged) and the CRB disagree, the CRB wins.

## 1. Incapacitation

- **Wounds: strictly greater than the threshold.** A PC who suffers wounds greater than their wound threshold is knocked out and incapacitated until their wounds no longer exceed it, and immediately suffers one Critical Injury (CRB p. 112, "Exceeding Wound Threshold"). The attack rules say the same: a crit is generated when the target suffers wounds greater than its wound threshold (CRB p. 103). Wounds equal to the threshold do not incapacitate. **Confirmed.**
  - Wording wobble in the CRB: p. 113 (and "States of Health", same page) says the character must heal until wounds are _below_ the threshold, while p. 112 says _no longer exceed_. Both agree on when incapacitation starts (> threshold); they differ by one wound on when it ends. Use "≤ threshold ends it" (p. 112), consistent with the strain rule.
  - Wounds past the threshold are still tracked, up to a maximum of twice the wound threshold (CRB p. 113). The wound counter must be allowed to go above the threshold, capped at 2 × threshold.
- **Strain: strictly greater than the threshold.** A character who has suffered strain greater than their strain threshold is incapacitated until strain no longer exceeds it (CRB p. 113, "Exceeding Strain Threshold"; repeated in "States of Health", p. 113). **Confirmed.**
- **NPCs without a strain threshold.** Non-player characters and creatures apply strain directly to their wound threshold, unless they are nemeses (CRB p. 113; also p. 112). Only nemeses have strain thresholds in their profiles (CRB p. 134). **Confirmed.**
  - Soak: _strain damage_ (e.g. Stun Damage quality) is reduced by soak; plain _strain_ (e.g. the Stun quality, voluntary strain) is not (CRB p. 88). This applies before the strain is converted to wounds.
- **Rivals** follow most PC rules, but cannot suffer strain: anything that would inflict strain inflicts the same number of wounds instead, including strain they pay for their own abilities (CRB p. 133). **Confirmed.**
- **Minions** do not suffer strain unless their profile says otherwise; anything that would inflict strain inflicts wounds instead, and they cannot voluntarily suffer strain (CRB p. 132). **Confirmed.**
- **Nemeses** suffer strain and wounds normally, like PCs (CRB p. 133). **Confirmed.**
- **NPCs exceeding their wound threshold** are _defeated_ (dead, unconscious, out of the fight, at GM discretion), unless they are a nemesis (CRB p. 112). Rivals "suffer Critical Injuries normally", but may be killed outright on exceeding their threshold (CRB p. 133).
  - **Resolved (previously uncertain):** the automatic Critical Injury on exceeding the wound threshold is stated for PCs only (CRB p. 112). Minions and rivals are simply defeated. Nemeses are "identical to PCs in pretty much every respect" (CRB p. 133), so they follow the PC rule: incapacitated plus one Critical Injury. The CRB does not say this in so many words for nemeses; it follows from that sentence.

**Design check:** the canvas `incap = c.wounds > c.wt || (c.st !== undefined && c.strain > c.st)` matches the rule (strictly greater). Missing: for rivals and minions (no `st`), strain must be added to wounds instead of being tracked separately; wounds must be allowed past the threshold (to 2 × WT); and exceeding WT should prompt a Critical Injury for PCs and nemeses only, while a rival or minion is just marked defeated.

## 2. Minion groups

From CRB pp. 131-132 ("Minions", "Minion Rules") unless noted:

- **Same-type groups.** Only minions of the same type go in one group; minions can also act alone (CRB p. 132).
- **Pooled wound threshold.** A group has one wound threshold equal to the sum of its members' thresholds; wounds to any member go to the pool (CRB p. 132). **Confirmed.**
- **Members drop as the pool fills: "exceeds", not "equal".** Members are defeated one at a time each time total wounds _exceed_ a member's share of the pool; the CRB's own example is a group of street toughs (WT 4 each) losing one tough when it exceeds 4 wounds (CRB p. 132). **Resolved: exceeds.** So with WT 5, members fall at 6, 11, 16 … wounds, i.e. defeated = ceil(wounds / WT) − 1 (minimum 0), and the last member falls when wounds exceed the full pool. S1's "equal to" is an abridgement error; it is also inconsistent with the "one minion's worth of wounds plus one" crit rule below, which the CRB keeps.
- **Attacks hit the group.** Attackers attack the group as a whole, not an individual (CRB p. 132). **Confirmed.** The CRB does not state the "soak applied once" detail; that comes from S1 p. 11 and the multi-target FAQ entry (S2 p. 1): each minion hit by a Blast-type effect applies its soak and the rest goes to the group's pool; a condition applied to one minion affects the whole group.
- **One Initiative slot, one turn.** Not stated in the CRB's minion rules; the CRB only says you track what the group is doing rather than each NPC (CRB p. 131). S1 p. 11 (official) states the group uses one Initiative slot and takes one action and one maneuver. Keep S1 as the source for this point.
- **Critical Injuries on minions.** A lone minion that suffers a Critical Injury is immediately incapacitated; a group that suffers one takes one minion's worth of wounds plus one, so one member is incapacitated (CRB p. 132). No d100 roll. **Confirmed.** The sidebar on CRB p. 114 adds that a crit from a strain-damage weapon simply knocks such an adversary unconscious.
- **Skills scale with group size.** Minions have no skill ranks; a group gains one rank per member beyond the first, only in skills listed on the profile (CRB p. 132, worked example: three toughs = two ranks). Profiles mark these skills "group only" (CRB p. 134). Unlisted skills are rolled untrained. **Confirmed.**

**Design check:** unchanged in direction, one correction. A minion group is one combatant: one card, one initiative slot, a pooled wound track (members × WT), skill ranks = alive members − 1, and a "Critical Injury" button that adds WT + 1 wounds instead of rolling. **Correction:** the live member count must use "exceeds": defeated = clamp(ceil(wounds / WT) − 1, 0, members), alive = members − defeated. The earlier note's "one member lost per WT wounds" (from S1's "equal to") drops each member one wound too early.

## 3. Critical Injuries

- **Roll:** d100 on Table I.6-10: Critical Injury Result (CRB p. 115). **Confirmed** (the earlier "p. 115" citation was right).
- **+10 per existing crit.** Each Critical Injury the character is suffering from adds +10 to later Critical Injury rolls (CRB p. 114). A crit persists until healed even after its short-term effect has expired (CRB pp. 114 and 117, worked example with Off-Balance). Healed crits stop counting. **Confirmed.**
- **Multiple triggers in one attack.** New point from the CRB: if one attack generates enough Advantage to trigger the Critical rating more than once, make a single roll and add +10 per extra trigger (CRB p. 103).
- **Vicious:** adds 10 × the Vicious rating to the Critical Injury (or Hit) roll (CRB p. 89, Vicious 3 = +30). **Confirmed.**
- **Triggers:** spending Advantage equal to the weapon's Critical rating, or one Triumph regardless of the rating, on a hit that deals damage past soak (CRB p. 102); or a PC exceeding their wound threshold (CRB pp. 103, 112). **Confirmed.** Falling from long or extreme range also forces a crit at +50 / +75 (CRB p. 112, Table I.6-9).
- **Death:** a result of 151+ kills; 141-150 (The End Is Nigh) can also kill (CRB p. 116).

### Table comparison (canvas `CRITS` / `CRITS_EN` vs CRB Table I.6-10, p. 115)

**Ranges, names and severities: confirmed.** 30 rows of 5, except 131-140 and 141-150 which are 10 wide; Easy 01-40, Average 41-90, Hard 91-125, Daunting 126-150, Dead 151+ with no severity.

Do not use S1's table as a reference: it is an abridged 14-row version with different ranges.

Effect-text discrepancies (all **confirmed** against CRB p. 115):

| Range            | Result                                                                                                         | Canvas says                                          | Core Rulebook p. 115                                                                                                                                                                                               |
| ---------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 46-70, 81-90     | Head Ringer, Fearsome Wound, Agonizing Wound, Slightly Dazed, Scattered Senses, Hamstrung, Winded, Compromised | "until the end of the encounter"                     | "until this Critical Injury is healed" for every one of them. (76-80 Overpowered is a one-off effect with no duration, so the earlier "46-90" range was slightly too wide.) The canvas uses the Star Wars wording. |
| 91-95            | At the Brink                                                                                                   | 2 strain per action "until the end of the encounter" | **2** strain each time the target performs an action, until this Critical Injury is healed. S1's "1 strain" is an abridgement error.                                                                               |
| 101-105          | Maimed                                                                                                         | limb lost; +1 difficulty to checks that used it      | limb permanently lost; without a cybernetic or prosthetic replacement, the target cannot perform actions needing that limb, and all other actions add one Setback die until this Critical Injury is healed.        |
| 106-110, 126-130 | Horrific Injury, Gruesome Injury                                                                               | characteristic "chosen with a d10"                   | d10: 1-3 Brawn, 4-6 Agility, 7 Intellect, 8 Cunning, 9 Presence, 10 Willpower. Horrific: one point lower until healed. Gruesome: permanently one lower, minimum 1.                                                 |
| 116-120          | Blinded                                                                                                        | +2 difficulty, +3 for Perception and Vigilance       | **upgrade** the difficulty of all checks twice, and of Perception and Vigilance checks three times, until healed.                                                                                                  |
| 121-125          | Knocked Senseless                                                                                              | staggered "until the end of the encounter"           | staggered until this Critical Injury is healed.                                                                                                                                                                    |
| 131-140          | Bleeding Out                                                                                                   | matches                                              | adds: if the extra crit rolls Bleeding Out again, roll again.                                                                                                                                                      |
| 76-80            | Overpowered                                                                                                    | free attack with the same pool                       | the attacker may attack again as an incidental, using the exact same pool. Same meaning.                                                                                                                           |

Code check: the canvas computes `1 + floor(random*100) + 10 * c.crits.length`. That matches the base rule, provided healed crits are removed from `c.crits`. It has no Vicious input (and no "extra triggers" input), and it rolls for minions, which should never roll.

## 4. Structured initiative

From CRB p. 96 ("Structured gameplay", steps 1-5) unless noted:

- **Slots.** Every PC and NPC makes a Simple Cool check (when ready) or Vigilance check (when caught unaware; CRB p. 95 sidebar). Rank by successes, then by advantages; if a PC and an NPC are still tied, the PC ranks higher. PC results become PC slots, NPC results become NPC slots. **Confirmed.** The CRB gives no tie-break between two PCs or two NPCs; it does not matter, since slots of the same side are interchangeable.
- **Filling a PC slot:** the players agree on one PC who has not yet acted this round. **Confirmed.**
- **Filling an NPC slot:** the GM picks one NPC who has not yet acted this round. Any NPC may take any NPC slot. **Confirmed.**
- **Rounds.** When everyone has acted, the round ends; if the encounter continues, step 3 repeats with the same Initiative order from step 1 (CRB p. 96). **Confirmed** (now from the CRB rather than a fan summary).
- **Minion groups** use one slot: from S1 p. 11, not the CRB (see section 2).
- **Nemesis extra activation (optional rule).** A nemesis may roll Initiative twice and get two NPC slots, taking two turns per round (CRB p. 205). Optional, recommended only for a nemesis fighting alone.
- **Moving slots.** The GM may move a PC slot down or an NPC slot up the order (e.g. spending a Triumph or Despair, or for a narrative reason) as a GM technique (CRB p. 129). Some crit results also move a target's turn (Slowed Down: acts in the last allied slot on its next turn, CRB p. 115).
- **Adding or removing combatants mid-encounter: no official rule.** The CRB only creates slots in step 1 and reuses the same order every round (p. 96); the encounter-building advice mentions reinforcements joining the battle but gives no initiative procedure (CRB p. 240). Nothing says what happens to a slot when a combatant is defeated. **Confirmed: GM call.** Two readings consistent with the rules: (a) a newcomer rolls Cool/Vigilance and its slot is inserted at its rank; (b) slot count follows the number of combatants on each side. Since any NPC can fill any NPC slot, leftover NPC slots after a defeat would just let surviving NPCs act earlier; removing a slot keeps one turn per combatant per round, which step 3 requires ("from among the NPCs who have not yet acted").

**Design check:** unchanged. The slot model fits the rules: a list of PC/NPC slots with editable labels, "Next" moves through slots and wraps to round + 1, slots can be added or removed by the GM. Gaps: tracking who has acted this round (step 3 depends on it), inserting a new slot at its rolled position, letting the GM move a slot up or down (CRB p. 129), and optionally a second slot for a lone nemesis (CRB p. 205).
