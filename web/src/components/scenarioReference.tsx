import type { NpcRecord, Resolution, TalentRecord } from "@dm-display/shared";
import { useCallback } from "react";
import type { Illustration } from "../utils/illustrationScope";
import type { RuleLookup } from "../utils/ruleLookup";
import type { ReferenceRenderer } from "./MarkdownReader";
import { useRuleReferences } from "./RuleReference";

export type ScenarioReferenceContext = {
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
 * References in a Scenario: Rules and talents with popovers, and `[[npcs:…]]`
 * and `[[illustrations:…]]` as links to the References column.
 */
export function useScenarioReferences({
  ruleLookup,
  resolve,
  onOpenNpc,
  onOpenIllustration,
}: ScenarioReferenceContext): ReferenceRenderer {
  const renderRule = useRuleReferences(ruleLookup);
  return useCallback(
    (ref) => {
      const resolved = resolve(ref.type, ref.id);
      const label = ref.display ?? ref.id;
      if (resolved.kind === "illustration") {
        const { id } = resolved.illustration;
        return (
          <button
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
            type="button"
            data-npc-mention={id}
            className={LINK_CLS}
            onClick={() => onOpenNpc(id)}
          >
            {label}
          </button>
        );
      }
      return renderRule(ref);
    },
    [renderRule, resolve, onOpenNpc, onOpenIllustration],
  );
}
