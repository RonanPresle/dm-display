import {
  useId,
  useMemo,
  useRef,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import { useCatalog } from "../i18n/useCatalog";
import { applyEdit, editOf } from "../utils/applyEdit";
import type { Language } from "../utils/language";
import { toggleWrap, type WrapMark } from "../utils/markdownEdit";
import {
  countUnresolved,
  type PickerReference,
} from "../utils/referencePicker";
import { fieldClass } from "./ui/Field";

type MarkdownFieldProps = {
  /** Accessible name of the text, shown above it. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** The Language of the text. */
  lang: Language;
  /** What the text may cite. */
  references: readonly PickerReference[];
};

const TOOL =
  "inline-flex h-[26px] min-w-7 cursor-pointer items-center justify-center gap-1 rounded-sm border border-divider bg-transparent px-1.5 text-[12.5px] text-text hover:bg-text/7";

/** The mark a Ctrl (or ⌘) shortcut writes. */
const SHORTCUTS: Partial<Record<string, WrapMark>> = { b: "**", i: "_" };

const shortcutKey = (e: KeyboardEvent) =>
  (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey
    ? e.key.toLowerCase()
    : "";

/** One string of game text in one Language, edited as Markdown source. */
export function MarkdownField({
  label,
  value,
  onChange,
  lang,
  references,
}: MarkdownFieldProps) {
  const { tx } = useCatalog();
  const t = tx.markdownField;
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const missing = useMemo(
    () => countUnresolved(value, references),
    [value, references],
  );

  const wrap = (mark: WrapMark) => {
    if (!field.current) return;
    const placeholder = mark === "**" ? t.boldPlaceholder : t.italicPlaceholder;
    applyEdit(
      field.current,
      toggleWrap(editOf(field.current), mark, placeholder),
    );
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const mark = SHORTCUTS[shortcutKey(e)];
    if (mark === undefined) return;
    e.preventDefault();
    wrap(mark);
  };

  return (
    <div>
      <div className="mb-[5px] flex flex-wrap items-end justify-between gap-x-2 gap-y-1.5">
        <label htmlFor={id} className="text-xs text-text/70">
          {label}
        </label>
        <div role="toolbar" aria-label={t.toolbar} className="flex gap-1">
          <button
            type="button"
            className={`${TOOL} font-bold`}
            aria-label={t.bold}
            title={t.boldTitle}
            onClick={() => wrap("**")}
          >
            {"B"}
          </button>
          <button
            type="button"
            className={`${TOOL} font-serif italic`}
            aria-label={t.italic}
            title={t.italicTitle}
            onClick={() => wrap("_")}
          >
            {"I"}
          </button>
        </div>
      </div>
      <textarea
        ref={field}
        id={id}
        lang={lang}
        value={value}
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
          onChange(e.target.value)
        }
        onKeyDown={onKeyDown}
        className={`${fieldClass} min-h-[110px] leading-normal`}
      />
      <p role="status" className="m-0 text-[11.5px] text-neutral-700">
        {missing > 0 ? t.notFound(missing) : ""}
      </p>
    </div>
  );
}
