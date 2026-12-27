import { Link } from "lucide-react";
import {
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import { useCatalog } from "../i18n/useCatalog";
import { applyEdit, editOf } from "../utils/applyEdit";
import type { Language } from "../utils/language";
import {
  detectTrigger,
  insertReference,
  toggleWrap,
  type Trigger,
  type WrapMark,
} from "../utils/markdownEdit";
import {
  countUnresolved,
  type PickerReference,
} from "../utils/referencePicker";
import { ReferencePicker } from "./ReferencePicker";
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

/** The open picker: the typed trigger it replaces, or the selected words. */
type Picking = { trigger?: Trigger; selection: string };

/** The `[[` or `@` that the last keystroke completed. */
function typedTrigger(
  previous: string,
  area: HTMLTextAreaElement,
): Trigger | undefined {
  const { value, selectionStart } = area;
  const typed = value[selectionStart - 1];
  if (value.length !== previous.length + 1) return undefined;
  if (typed !== "@" && typed !== "[") return undefined;
  const trigger = detectTrigger(editOf(area));
  return trigger?.kind === "reference" ? trigger : undefined;
}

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
  const [picking, setPicking] = useState<Picking | null>(null);

  const openPicker = () => {
    if (!field.current) return;
    const { text, selection } = editOf(field.current);
    setPicking({
      selection: text.slice(selection.start, selection.end).trim(),
    });
  };

  const closePicker = () => {
    setPicking(null);
    field.current?.focus();
  };

  const pick = ({ type, id: target, name }: PickerReference) => {
    if (!field.current) return;
    // NPCs and Illustrations read as their target when no words are selected.
    const named = type !== "npcs" && type !== "illustrations";
    applyEdit(
      field.current,
      insertReference(
        editOf(field.current),
        { type, id: target, name: named ? name : undefined },
        picking?.trigger,
      ),
    );
    setPicking(null);
  };

  const onText = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const trigger = typedTrigger(value, e.target);
    // Any other edit moves what an open picker would replace, so it closes.
    setPicking(trigger ? { trigger, selection: "" } : null);
    onChange(e.target.value);
  };

  const wrap = (mark: WrapMark) => {
    if (!field.current) return;
    const placeholder = mark === "**" ? t.boldPlaceholder : t.italicPlaceholder;
    applyEdit(
      field.current,
      toggleWrap(editOf(field.current), mark, placeholder),
    );
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const key = shortcutKey(e);
    if (key === "k") {
      e.preventDefault();
      openPicker();
      return;
    }
    const mark = SHORTCUTS[key];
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
          <button
            type="button"
            className={`${TOOL} text-accent ${picking ? "border-accent" : ""}`}
            title={t.linkTitle}
            aria-expanded={picking !== null}
            onClick={picking ? closePicker : openPicker}
          >
            <Link aria-hidden="true" size={13} />
            {t.link}
          </button>
        </div>
      </div>
      {picking && (
        <ReferencePicker
          // A new trigger starts a fresh search.
          key={picking.trigger?.start}
          references={references}
          lang={lang}
          selection={picking.selection}
          onPick={pick}
          onClose={closePicker}
        />
      )}
      <textarea
        ref={field}
        id={id}
        lang={lang}
        value={value}
        onChange={onText}
        onKeyDown={onKeyDown}
        className={`${fieldClass} min-h-[110px] leading-normal`}
      />
      <output className="block text-[11.5px] text-neutral-700">
        {missing > 0 ? t.notFound(missing) : ""}
      </output>
    </div>
  );
}
