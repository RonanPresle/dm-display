import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { Catalog } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import { useOverlay } from "../hooks/useOverlay";
import type { Language } from "../utils/language";
import {
  referenceTypes,
  searchReferences,
  type PickerReference,
  type ReferenceType,
} from "../utils/referencePicker";
import { Button } from "./ui/Button";
import { fieldClass } from "./ui/Field";
import { SegmentedControl } from "./ui/SegmentedControl";
import { Tag } from "./ui/Tag";

type Filter = ReferenceType | "all";

const segmentOf = (type: ReferenceType, tx: Catalog) =>
  type === "talents" || type === "npcs" || type === "illustrations"
    ? tx.markdownField[type].segment
    : tx.rules[type];

const tagOf = (type: ReferenceType, tx: Catalog) =>
  type === "talents" || type === "npcs" || type === "illustrations"
    ? tx.markdownField[type].tag
    : tx.rules.tag[type];

/** The wording of a profile's picker. */
export type PickerTexts = { title: string; search: string; hint: string };

type ReferencePickerProps = {
  texts: PickerTexts;
  references: readonly PickerReference[];
  /** The field's Language, which orders the names. */
  lang: Language;
  /** The selected words the Reference will read as, if any. */
  selection: string;
  onPick: (reference: PickerReference) => void;
  onClose: () => void;
};

/** A search over what a text may cite; Enter inserts the highlighted entry. */
export function ReferencePicker({
  texts,
  references,
  lang,
  selection,
  onPick,
  onClose,
}: ReferencePickerProps) {
  const { tx } = useCatalog();
  const t = tx.markdownField;
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [highlight, setHighlight] = useState(0);
  const items = searchReferences(references, query, filter, lang);
  const active = items[highlight];
  const optionId = (index: number) => `${listId}-${index}`;

  useOverlay(true, onClose);
  useEffect(() => input.current?.focus(), []);
  useEffect(() => {
    // jsdom has no layout, hence no scrolling.
    document
      .getElementById(`${listId}-${highlight}`)
      ?.scrollIntoView?.({ block: "nearest" });
  }, [listId, highlight]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (active) onPick(active);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      const n = items.length || 1;
      setHighlight((highlight + step + n) % n);
    }
  };

  return (
    <dialog
      open
      aria-label={texts.title}
      className="static m-0 mb-1.5 flex w-full flex-col gap-1.5 rounded-md border border-accent bg-bg p-2 shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          ref={input}
          type="search"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={active ? optionId(highlight) : undefined}
          aria-label={texts.search}
          placeholder={texts.search}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setHighlight(0);
          }}
          onKeyDown={onKeyDown}
          className={`${fieldClass} min-w-[150px] flex-1`}
        />
        <Button
          variant="icon"
          icon={X}
          aria-label={t.close}
          onClick={onClose}
        />
      </div>
      <div className="max-w-full self-start overflow-x-auto">
        <SegmentedControl<Filter>
          label={t.filterByType}
          value={filter}
          options={[
            { value: "all", label: t.all },
            ...referenceTypes(references).map((type) => ({
              value: type,
              label: segmentOf(type, tx),
            })),
          ]}
          onChange={(value) => {
            setFilter(value);
            setHighlight(0);
          }}
        />
      </div>
      {/* A combobox's list: focus stays in the search, which names the active option. */}
      <div
        id={listId}
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a <select> takes no such list
        role="listbox"
        aria-label={texts.title}
        className="flex max-h-[230px] flex-col overflow-y-auto border-t border-divider"
      >
        {items.map((item, i) => (
          <button
            key={`${item.type}:${item.id}`}
            id={optionId(i)}
            type="button"
            // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an <option> holds no layout
            role="option"
            aria-selected={i === highlight}
            onClick={() => onPick(item)}
            className={`grid w-full shrink-0 cursor-pointer grid-cols-[minmax(0,1fr)_auto] gap-x-2 border-b border-divider p-1.5 text-left text-text ${i === highlight ? "bg-accent/10" : "hover:bg-text/7"}`}
          >
            <span className="min-w-0 text-[13.5px] font-semibold">
              {item.name}{" "}
              <span className="text-[11.5px] font-normal text-neutral-700 italic">
                {item.otherName === item.name ? "" : item.otherName}
              </span>
            </span>
            <span className="self-center">
              <Tag variant="neutral" compact>
                {tagOf(item.type, tx)}
              </Tag>
            </span>
            <span className="col-span-full truncate text-xs text-neutral-700">
              {item.description}
            </span>
          </button>
        ))}
      </div>
      {items.length === 0 && (
        <p className="m-0 px-1 py-2 text-[12.5px] text-neutral-700 italic">
          {t.noResult}
        </p>
      )}
      <div className="text-[11.5px] text-neutral-700">
        {selection ? t.hintSelection(selection) : texts.hint}
      </div>
    </dialog>
  );
}
