import {
  pickText,
  type FreeText,
  type NpcRecord,
  type Resolution,
  type TalentRecord,
} from "@dm-display/shared";
import { useCallback } from "react";
import { useCatalog } from "../i18n/useCatalog";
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
  const { language } = useCatalog();
  return useCallback(
    (ref) => {
      const resolved = resolve(ref.type, ref.id);
      /** The words written, else the target's name or title. */
      const label = (name: FreeText) => {
        if (ref.display !== undefined) return ref.display;
        const { text, lang } = pickText(name, language);
        return <span lang={lang}>{text}</span>;
      };
      if (resolved.kind === "illustration") {
        const { id, title } = resolved.illustration;
        return (
          <button
            type="button"
            data-illustration-mention={id}
            className={LINK_CLS}
            onClick={() => onOpenIllustration(id)}
          >
            {label(title)}
          </button>
        );
      }
      if (resolved.kind === "npc") {
        const { id, name } = resolved.npc;
        return (
          <button
            type="button"
            data-npc-mention={id}
            className={LINK_CLS}
            onClick={() => onOpenNpc(id)}
          >
            {label(name)}
          </button>
        );
      }
      return renderRule(ref);
    },
    [renderRule, resolve, onOpenNpc, onOpenIllustration, language],
  );
}
