import { useCatalog } from "../i18n/useCatalog";
import { Tag } from "./ui/Tag";

/**
 * Marks Custom content (a talent or a Rule) as GM Screen v2 draws it on a
 * talent card: an outline tag, labelled in the screen Language.
 */
export function CustomBadge() {
  const { tx } = useCatalog();
  return (
    <Tag variant="outline" compact>
      {tx.custom}
    </Tag>
  );
}
