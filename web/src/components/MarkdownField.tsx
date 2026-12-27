import {
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import { useBlockMenu } from "../hooks/useBlockMenu";
import { CATALOGS, type Catalog } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import { applyEdit, editOf } from "../utils/applyEdit";
import type { Language } from "../utils/language";
import {
  LINE_PREFIXES,
  lineKind,
  type LineKind,
} from "../utils/markdownBlocks";
import {
  continueList,
  detectTrigger,
  insertBlock,
  insertReference,
  toggleLinePrefix,
  toggleWrap,
  type Edit,
  type Trigger,
  type WrapMark,
} from "../utils/markdownEdit";
import {
  countUnresolved,
  type PickerReference,
} from "../utils/referencePicker";
import { BlockMenu } from "./BlockMenu";
import { MarkdownToolbar, type BlockTools } from "./MarkdownToolbar";
import { ReferencePicker, type PickerTexts } from "./ReferencePicker";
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
  /** `document` adds the blocks and fills its container, for a long text. */
  profile?: "inline" | "document";
};

const DOCUMENT_AREA =
  "min-h-[200px] w-full flex-1 resize-none bg-transparent px-[18px] pt-3.5 pb-10 font-mono text-[13px] leading-[1.7] text-text caret-accent";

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

const pickerTexts = (
  t: Catalog["markdownField"],
  isDocument: boolean,
): PickerTexts =>
  isDocument
    ? {
        title: t.document.link,
        search: t.document.search,
        hint: t.document.pickerHint,
      }
    : { title: t.link, search: t.search, hint: t.hint };

/** One string of game text in one Language, edited as Markdown source. */
export function MarkdownField({
  label,
  value,
  onChange,
  lang,
  references,
  profile = "inline",
}: MarkdownFieldProps) {
  const { tx } = useCatalog();
  const t = tx.markdownField;
  // What is written into the text is in its Language, not the screen's.
  const content = CATALOGS[lang];
  const written = content.markdownField;
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const missing = useMemo(
    () => countUnresolved(value, references),
    [value, references],
  );
  const [picking, setPicking] = useState<Picking | null>(null);
  const [caret, setCaret] = useState(0);
  const isDocument = profile === "document";

  const apply = (edit: (input: Edit) => Edit) => {
    if (!field.current) return;
    applyEdit(field.current, edit(editOf(field.current)));
    setCaret(field.current.selectionStart);
  };

  const menu = useBlockMenu({
    apply,
    content,
    onReference: () => setPicking({ selection: "" }),
  });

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
    // NPCs and Illustrations read as their target when no words are selected.
    const named = type !== "npcs" && type !== "illustrations";
    apply((input) =>
      insertReference(
        input,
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
    if (isDocument) menu.onText(value, e.target);
    onChange(e.target.value);
  };

  const wrap = (mark: WrapMark) => {
    const placeholder = mark === "**" ? written.boldPlaceholder : written.italicPlaceholder;
    apply((input) => toggleWrap(input, mark, placeholder));
  };

  const setKind = (kind: LineKind) =>
    apply((input) => toggleLinePrefix(input, LINE_PREFIXES[kind]));

  const blocks: BlockTools = {
    kind: lineKind(value, caret),
    onKind: setKind,
    onBullet: () => setKind("li"),
    onQuote: () => setKind("quote"),
    onTable: () => apply((input) => insertBlock(input, written.document.tableBlock)),
  };

  /** Enter in a list starts the next item. */
  const onEnter = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
    const next = continueList(editOf(e.currentTarget));
    if (!next) return;
    e.preventDefault();
    apply(() => next);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (menu.onKeyDown(e)) return;
    if (isDocument && e.key === "Enter") onEnter(e);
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

  const toolbar = (
    <MarkdownToolbar
      blocks={isDocument ? blocks : undefined}
      picking={picking !== null}
      onWrap={wrap}
      onLink={picking ? closePicker : openPicker}
      className={isDocument ? "border-b border-divider px-3.5 py-[7px]" : ""}
    />
  );
  const picker = picking && (
    <ReferencePicker
      // A new trigger starts a fresh search.
      key={picking.trigger?.start}
      texts={pickerTexts(t, isDocument)}
      references={references}
      lang={lang}
      selection={picking.selection}
      onPick={pick}
      onClose={closePicker}
    />
  );
  const area = (
    <textarea
      ref={field}
      id={id}
      lang={lang}
      value={value}
      onChange={onText}
      onKeyDown={onKeyDown}
      onSelect={(e) => {
        setCaret(e.currentTarget.selectionStart);
        menu.onSelect(e.currentTarget);
      }}
      aria-controls={menu.open ? menu.id : undefined}
      aria-activedescendant={menu.activeId}
      className={
        isDocument
          ? DOCUMENT_AREA
          : `${fieldClass} min-h-[110px] leading-normal`
      }
    />
  );
  const notFound = (
    <output className={isDocument ? "" : "block"}>
      {missing > 0 ? t.notFound(missing) : ""}
    </output>
  );

  if (isDocument) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        {toolbar}
        {menu.open && (
          <BlockMenu
            id={menu.id}
            items={menu.items}
            highlight={menu.highlight}
            onPick={menu.pick}
            onClose={menu.close}
          />
        )}
        {picker && <div className="mx-3.5 mt-2">{picker}</div>}
        {area}
        <div className="border-t border-divider px-3.5 py-1.5 text-[11.5px] leading-[1.45] text-neutral-700">
          <strong className="font-semibold text-text">{notFound}</strong>
          {missing > 0 && " · "}
          {t.document.hint}
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="mb-[5px] flex flex-wrap items-end justify-between gap-x-2 gap-y-1.5">
        <label htmlFor={id} className="text-xs text-text/70">
          {label}
        </label>
        {toolbar}
      </div>
      {picker}
      {area}
      <div className="text-[11.5px] text-neutral-700">{notFound}</div>
    </div>
  );
}
