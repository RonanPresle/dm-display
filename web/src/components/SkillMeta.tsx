import type { SkillEntry } from "@dm-display/shared";
import { useCatalog } from "../i18n/useCatalog";
import { RuleOrigin } from "./RuleOrigin";
import { Tag } from "./ui/Tag";

/** A Skill's characteristic and origin: its book when Official, the Custom badge otherwise. */
export function SkillMeta({ skill }: { skill: SkillEntry }) {
  const { tx } = useCatalog();
  return (
    <span className="flex flex-wrap items-center gap-1">
      <Tag variant="neutral" compact>
        {tx.npcSheet.characteristicNames[skill.characteristic]}
      </Tag>
      <RuleOrigin source={skill.source} />
    </span>
  );
}
