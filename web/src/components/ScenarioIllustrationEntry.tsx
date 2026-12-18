import { pickText } from "@dm-display/shared";
import { useState } from "react";
import { useCatalog } from "../i18n/useCatalog";
import type { Illustration } from "../utils/illustrationScope";
import { BrokenIllustration } from "./BrokenIllustration";
import { Tag } from "./ui/Tag";

export type ScenarioIllustrationEntryProps = {
  illustration: Illustration;
  /** The Scenario's World: only another World's Illustration is tagged. */
  world: string;
  highlighted: boolean;
  onZoom: (illustration: Illustration) => void;
  onMention: (id: string) => void;
};

const RING =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent";

/** One cited Illustration: a 3:2 thumbnail, its title, a link to its mention. */
export function ScenarioIllustrationEntry({
  illustration,
  world,
  highlighted,
  onZoom,
  onMention,
}: ScenarioIllustrationEntryProps) {
  const { tx, language } = useCatalog();
  const [broken, setBroken] = useState(false);
  const title = pickText(illustration.title, language).text;
  const zoomLabel = tx.scenario.references.zoomOf(title);
  const otherWorld =
    illustration.world !== null && illustration.world !== world;
  return (
    <li
      data-illustration-entry={illustration.id}
      className={`flex flex-col gap-2 rounded-md border p-2 transition-colors ${
        highlighted ? "border-accent bg-accent-100" : "border-divider"
      }`}
    >
      <button
        type="button"
        aria-label={zoomLabel}
        onClick={() => onZoom(illustration)}
        className={`relative aspect-[3/2] w-full cursor-zoom-in overflow-hidden rounded bg-surface p-0 ${RING}`}
      >
        {broken ? (
          <BrokenIllustration className="size-full" />
        ) : (
          <img
            src={illustration.url}
            alt=""
            loading="lazy"
            onError={() => setBroken(true)}
            className="size-full object-cover object-center"
          />
        )}
      </button>
      <div className="flex items-baseline gap-2">
        <button
          type="button"
          onClick={() => onZoom(illustration)}
          className={`min-w-0 flex-1 cursor-zoom-in rounded text-left font-heading text-base leading-tight ${RING}`}
        >
          {title}
        </button>
        {otherWorld && (
          <Tag variant="neutral" compact>
            {illustration.world}
          </Tag>
        )}
        <button
          type="button"
          aria-label={tx.scenario.references.mentionOf(title)}
          onClick={() => onMention(illustration.id)}
          className={`shrink-0 cursor-pointer rounded text-[11px] text-accent underline underline-offset-2 ${RING}`}
        >
          {tx.scenario.references.mention}
        </button>
      </div>
    </li>
  );
}
