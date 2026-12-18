import { ILLUSTRATION_CATEGORIES, pickText } from "@dm-display/shared";
import { Maximize2 } from "lucide-react";
import { memo, useState } from "react";
import { useCatalog } from "../i18n/useCatalog";
import {
  filterByCategory,
  scopeIllustrations,
  type CategoryFilter,
  type Illustration,
} from "../utils/illustrationScope";
import { ALL_WORLDS } from "../utils/pages";
import { BrokenIllustration } from "./BrokenIllustration";
import { IllustrationZoom } from "./IllustrationZoom";
import { ResourceError } from "./ResourceError";
import { Button } from "./ui/Button";
import { SegmentedControl } from "./ui/SegmentedControl";
import { StableText } from "./ui/StableText";
import { Tag } from "./ui/Tag";

export type IllustrationsViewProps = {
  illustrations: readonly Illustration[];
  /** The selected World, or `ALL_WORLDS`. */
  world: string;
  /** Why the catalog could not load, already worded. */
  error: string | null;
};

const FRAME =
  "relative aspect-[3/2] overflow-hidden bg-surface outline outline-divider";

function IllustrationCard({
  illustration,
  showWorld,
  onZoom,
}: {
  illustration: Illustration;
  showWorld: boolean;
  onZoom: (illustration: Illustration) => void;
}) {
  const { tx, language } = useCatalog();
  const [broken, setBroken] = useState(false);
  const title = pickText(illustration.title, language).text;
  return (
    <figure className="m-0 flex flex-col gap-2">
      <div className={FRAME}>
        {broken ? (
          <BrokenIllustration className="size-full" />
        ) : (
          <img
            src={illustration.url}
            alt={title}
            loading="lazy"
            onError={() => setBroken(true)}
            className="size-full object-contain object-center"
          />
        )}
        <button
          type="button"
          aria-label={tx.illustrations.showLarge}
          title={tx.illustrations.showLarge}
          onClick={() => onZoom(illustration)}
          className="absolute top-3 right-3 grid size-[30px] cursor-pointer place-items-center rounded-sm border border-divider bg-bg p-0 text-text"
        >
          <Maximize2 size={15} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
      <figcaption className="flex items-baseline gap-2 text-[13px]">
        <h3 className="mr-auto font-heading text-[18px] font-(--font-heading-weight)">
          {title}
        </h3>
        <Tag variant="neutral" compact>
          {tx.illustrations.category[illustration.category]}
        </Tag>
        {showWorld && (
          <Tag variant="neutral" compact>
            {illustration.world ?? tx.illustrations.commonScope}
          </Tag>
        )}
      </figcaption>
    </figure>
  );
}

type EmptyTexts = Pick<
  ReturnType<typeof useCatalog>["tx"]["illustrations"],
  "emptyAll" | "emptyWorld" | "emptyCategory"
>;

/** Nothing in the scope says so; something in the scope but not the category blames the category. */
function emptyText(inScope: number, allWorlds: boolean, t: EmptyTexts) {
  if (inScope > 0) return t.emptyCategory;
  return allWorlds ? t.emptyAll : t.emptyWorld;
}

/** The Illustrations Page: the scope's grid under a category control. */
export const IllustrationsView = memo(function IllustrationsView({
  illustrations,
  world,
  error,
}: IllustrationsViewProps) {
  const { tx } = useCatalog();
  const t = tx.illustrations;
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [zoomed, setZoomed] = useState<Illustration | null>(null);
  const inScope = scopeIllustrations(illustrations, world);
  const visible = filterByCategory(inScope, category);
  const options = [
    { value: "all" as const, label: t.all },
    ...ILLUSTRATION_CATEGORIES.map((value) => ({
      value,
      label: t.categories[value],
    })),
  ];
  return (
    <div className="space-y-4">
      {error && <ResourceError message={t.unavailable(error)} />}
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="mr-2 font-heading text-[26px] leading-tight font-(--font-heading-weight)">
          {tx.pages.images}
        </h2>
        <SegmentedControl
          label={t.categoryFilter}
          value={category}
          options={options}
          onChange={setCategory}
        />
        {category !== "all" && (
          <Button
            variant="ghost"
            className="h-[34px] text-[13px]"
            onClick={() => setCategory("all")}
          >
            <StableText text={(c) => c.filterBar.clear} />
          </Button>
        )}
        <span className="ml-auto text-[12.5px] text-text/70">
          {t.count(visible.length)}
        </span>
      </div>
      {visible.length === 0 ? (
        <p className="text-sm text-text/70 italic">
          {emptyText(inScope.length, world === ALL_WORLDS, t)}
        </p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] items-start gap-[18px]">
          {visible.map((i, index) => (
            <IllustrationCard
              key={`${index}-${i.id}`}
              illustration={i}
              showWorld={world === ALL_WORLDS}
              onZoom={setZoomed}
            />
          ))}
        </div>
      )}
      {zoomed && (
        <IllustrationZoom
          illustration={zoomed}
          onClose={() => setZoomed(null)}
        />
      )}
    </div>
  );
});
