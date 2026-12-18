import { parseRuleMarkup, type NpcRecord } from "@dm-display/shared";
import { Fragment } from "react";
import type { RuleLookup } from "../utils/ruleLookup";
import { npcStem } from "../utils/scenarioReferences";
import { RuleReference } from "./RuleMarkupText";

export type ScenarioTextProps = {
  text: string;
  ruleLookup: RuleLookup;
  /** The NPCs of the Scenario's World a `[[npcs:…]]` can name. */
  npcs: readonly NpcRecord[];
  onOpenNpc: (npcId: string) => void;
};

const LINK_CLS =
  "cursor-pointer rounded-xs text-accent underline underline-offset-2 hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-accent";

/**
 * Scenario text: rule markup with popovers, and `[[npcs:…]]` as a link to the
 * References column (plain text when it names no NPC of the World).
 */
export function ScenarioText({
  text,
  ruleLookup,
  npcs,
  onOpenNpc,
}: ScenarioTextProps) {
  return parseRuleMarkup(text).map((seg, i) => {
    if (seg.kind === "text") return <Fragment key={i}>{seg.text}</Fragment>;
    const npc =
      seg.type === "npcs" ? npcs.find((n) => npcStem(n) === seg.id) : undefined;
    return (
      <Fragment key={i}>
        {npc ? (
          <button
            type="button"
            data-npc-mention={npc.id}
            className={LINK_CLS}
            onClick={() => onOpenNpc(npc.id)}
          >
            {seg.display ?? seg.id}
          </button>
        ) : (
          <RuleReference
            type={seg.type}
            id={seg.id}
            display={seg.display}
            lookup={ruleLookup}
          />
        )}
      </Fragment>
    );
  });
}
