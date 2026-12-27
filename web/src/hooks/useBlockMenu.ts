import { useId, useState, type KeyboardEvent } from "react";
import { steppedHighlight } from "./useHighlight";
import type { Catalog } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import { applyBlock, searchBlocks, type BlockKind } from "../utils/blockMenu";
import { editOf } from "../utils/applyEdit";
import { detectTrigger, type Edit, type Trigger } from "../utils/markdownEdit";

/** The `/` the keystroke typed at the start of a line. */
function typedSlash(previous: string, area: HTMLTextAreaElement) {
  if (area.value.length !== previous.length + 1) return undefined;
  if (area.value[area.selectionStart - 1] !== "/") return undefined;
  const trigger = detectTrigger(editOf(area));
  return trigger?.kind === "slash" ? trigger : undefined;
}

/** The trigger that opened the menu, with its query as it is now. */
function stillTyped(open: Trigger, area: HTMLTextAreaElement) {
  const trigger = detectTrigger(editOf(area));
  return trigger?.kind === "slash" && trigger.start === open.start
    ? trigger
    : undefined;
}

type BlockMenuOptions = {
  apply: (edit: (input: Edit) => Edit) => void;
  /** The catalog of the text's Language, which the blocks are written in. */
  content: Catalog;
  /** Called once a `ref` has removed its `/query`. */
  onReference: () => void;
};

/** The state and keys of a textarea's `/` menu; focus stays in the textarea. */
export function useBlockMenu({
  apply,
  content,
  onReference,
}: BlockMenuOptions) {
  const { tx } = useCatalog();
  const id = useId();
  const [trigger, setTrigger] = useState<Trigger>();
  const [highlight, setHighlight] = useState(0);
  const items = trigger ? searchBlocks(trigger.query, tx) : [];

  const close = () => setTrigger(undefined);

  const pick = (kind: BlockKind) => {
    if (!trigger) return;
    apply((input) => applyBlock(input, trigger, kind, content));
    close();
    if (kind === "ref") onReference();
  };

  const onText = (previous: string, area: HTMLTextAreaElement) => {
    const next = trigger
      ? stillTyped(trigger, area)
      : typedSlash(previous, area);
    setTrigger(next);
    setHighlight(0);
  };

  /** Moving the caret out of the `/query` closes the menu. */
  const onSelect = (area: HTMLTextAreaElement) => {
    if (trigger && !stillTyped(trigger, area)) close();
  };

  /** Whether the menu took the key. */
  const onKeyDown = (e: KeyboardEvent) => {
    if (items.length === 0) return false;
    const next = steppedHighlight(e.key, highlight, items.length);
    if (next !== null) {
      setHighlight(next);
    } else if (e.key === "Enter" || e.key === "Tab") {
      const item = items[highlight];
      if (item) pick(item.kind);
    } else {
      return false;
    }
    e.preventDefault();
    return true;
  };

  return {
    open: trigger !== undefined,
    id,
    items,
    highlight,
    activeId: items[highlight] && `${id}-${highlight}`,
    pick,
    close,
    onText,
    onSelect,
    onKeyDown,
  };
}
