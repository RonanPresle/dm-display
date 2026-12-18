import type { SkillEntry } from "@dm-display/shared";
import { useCatalog } from "../i18n/useCatalog";
import { Tag } from "./ui/Tag";

/** A Skill's characteristic and, for an Official one, its book. */
export function SkillMeta({ skill }: { skill: SkillEntry }) {
  const { tx } = useCatalog();
  return (
    <div className="flex flex-wrap gap-1">
      <Tag variant="neutral" compact>
        {tx.npcSheet.characteristicNames[skill.characteristic]}
      </Tag>
      {skill.source && (
        <Tag variant="outline" compact>
          {tx.npcSheet.officialBooks[skill.source]}
        </Tag>
      )}
    </div>
  );
}
