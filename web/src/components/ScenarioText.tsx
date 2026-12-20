import {
  parseRuleMarkup,
  type NpcRecord,
  type Resolution,
  type TalentRecord,
} from "@dm-display/shared";
import { Fragment } from "react";
import type { RuleLookup } from "../utils/ruleLookup";
import type { Illustration } from "../utils/illustrationScope";
import { RuleReference } from "./RuleMarkupText";

export type ScenarioTextProps = {
  text: string;
  ruleLookup: RuleLookup;
  /** The Scenario resolver: Rules, talents, its World's NPCs, Illustrations. */
  resolve: (
    type: string,
    id: string,
  ) => Resolution<TalentRecord, NpcRecord, Illustration>;
  onOpenNpc: (npcId: string) => void;
  onOpenIllustration: (id: string) => void;
};

const LINK_CLS =
  "cursor-pointer rounded-xs text-accent underline underline-offset-2 hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-accent";

/**
 * Scenario text: rule markup with popovers, and `[[npcs:…]]` as a link to the
 * References column (plain text when it names no NPC of the World), and
 * `[[illustrations:…]]` the same way (plain text when it resolves to none).
 */
export function ScenarioText({
  text,
  ruleLookup,
  resolve,
  onOpenNpc,
  onOpenIllustration,
}: ScenarioTextProps) {
  return parseRuleMarkup(text).map((seg, i) => {
    if (seg.kind === "text") return <Fragment key={i}>{seg.text}</Fragment>;
    const resolved = resolve(seg.type, seg.id);
    const label = seg.display ?? seg.id;
    if (resolved.kind === "illustration") {
      const { id } = resolved.illustration;
      return (
        <button
          key={i}
          type="button"
          data-illustration-mention={id}
          className={LINK_CLS}
          onClick={() => onOpenIllustration(id)}
        >
          {label}
        </button>
      );
    }
    if (resolved.kind === "npc") {
      const { id } = resolved.npc;
      return (
        <button
          key={i}
          type="button"
          data-npc-mention={id}
          className={LINK_CLS}
          onClick={() => onOpenNpc(id)}
        >
          {label}
        </button>
      );
    }
    return (
      <RuleReference
        key={i}
        type={seg.type}
        id={seg.id}
        display={seg.display}
        lookup={ruleLookup}
      />
    );
  });
}
