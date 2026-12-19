import type { OfficialBook } from "@dm-display/shared";
import { useCatalog } from "../i18n/useCatalog";
import { Tag } from "./ui/Tag";

/** The book of an Official Rule as a header tag, labelled in the screen Language; nothing for a Custom one. */
export function RuleBook({ source }: { source?: OfficialBook }) {
  const { tx } = useCatalog();
  if (!source) return null;
  return (
    <Tag variant="outline" compact>
      {tx.npcSheet.officialBooks[source]}
    </Tag>
  );
}
