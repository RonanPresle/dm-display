import type { OfficialBook } from "@dm-display/shared";
import { useCatalog } from "../i18n/useCatalog";
import { CustomBadge } from "./CustomBadge";
import { Tag } from "./ui/Tag";

/** The origin of a Rule as a header tag: its book when Official, the Custom badge otherwise. */
export function RuleBook({ source }: { source?: OfficialBook }) {
  const { tx } = useCatalog();
  if (!source) return <CustomBadge />;
  return (
    <Tag variant="outline" compact>
      {tx.npcSheet.officialBooks[source]}
    </Tag>
  );
}
