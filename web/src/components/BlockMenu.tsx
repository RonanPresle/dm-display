import { useEffect } from "react";
import { useOverlay } from "../hooks/useOverlay";
import { useCatalog } from "../i18n/useCatalog";
import type { Block, BlockKind } from "../utils/blockMenu";

type BlockMenuProps = {
  /** Of the list; option `i` is `${id}-${i}`. */
  id: string;
  items: readonly Block[];
  highlight: number;
  onPick: (kind: BlockKind) => void;
  onClose: () => void;
};

/** The blocks of the `/` menu; its textarea keeps the focus and the keys. */
export function BlockMenu({
  id,
  items,
  highlight,
  onPick,
  onClose,
}: BlockMenuProps) {
  const { tx } = useCatalog();
  const t = tx.markdownField.document;
  useOverlay(true, onClose);
  useEffect(() => {
    // jsdom has no layout, hence no scrolling.
    document
      .getElementById(`${id}-${highlight}`)
      ?.scrollIntoView?.({ block: "nearest" });
  }, [id, highlight]);

  return (
    <div className="mx-3.5 mt-2 flex max-h-[260px] shrink-0 flex-col overflow-y-auto rounded-md border border-accent bg-bg shadow-sm">
      <div
        id={id}
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a <select> takes no such list
        role="listbox"
        aria-label={t.blocks}
        className="flex flex-col"
      >
        {items.map((item, i) => (
          <button
            key={item.kind}
            id={`${id}-${i}`}
            type="button"
            // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an <option> holds no layout
            role="option"
            tabIndex={-1}
            aria-selected={i === highlight}
            // The textarea keeps its focus and caret.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(item.kind)}
            className={`flex w-full shrink-0 cursor-pointer items-baseline gap-2.5 border-b border-divider px-2.5 py-1.5 text-left text-text ${i === highlight ? "bg-accent/10" : "hover:bg-text/7"}`}
          >
            <span className="min-w-[110px] text-[13.5px] font-semibold">
              {item.label}
            </span>
            <span className="font-mono text-xs text-neutral-700">
              {item.hint}
            </span>
          </button>
        ))}
      </div>
      {items.length === 0 && (
        <p className="m-0 px-2.5 py-2 text-[12.5px] text-neutral-700 italic">
          {t.noBlock}
        </p>
      )}
    </div>
  );
}
