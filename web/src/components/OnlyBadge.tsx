import type { PickedText } from "@dm-display/shared";
import { useCatalog } from "../i18n/useCatalog";

/** "EN seul" when any of `picks` stands in for the screen Language. */
export function OnlyBadge(p: {
  picks: readonly PickedText[];
  className: string;
}) {
  const { tx } = useCatalog();
  const lang = p.picks.find((pick) => pick.isFallback)?.lang;
  if (!lang) return null;
  return (
    <span className={p.className}>{tx.freeText.only(lang.toUpperCase())}</span>
  );
}
