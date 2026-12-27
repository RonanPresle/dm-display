import { Link, List, Quote, Table } from "lucide-react";
import { useCatalog } from "../i18n/useCatalog";
import { LINE_KINDS, type LineKind } from "../utils/markdownBlocks";
import type { WrapMark } from "../utils/markdownEdit";
import { Select } from "./ui/Select";

const TOOL =
  "inline-flex h-[26px] min-w-7 cursor-pointer items-center justify-center gap-1 rounded-sm border border-divider bg-transparent px-1.5 text-[12.5px] text-text hover:bg-text/7";

const Separator = () => (
  <span aria-hidden="true" className="mx-[3px] h-[18px] w-px bg-divider" />
);

/** The block buttons the `document` profile adds. */
export type BlockTools = {
  /** The kind of the caret's line. */
  kind: LineKind;
  onKind: (kind: LineKind) => void;
  onBullet: () => void;
  onQuote: () => void;
  onTable: () => void;
};

function BlockButtons({ kind, onKind, ...on }: BlockTools) {
  const { tx } = useCatalog();
  const t = tx.markdownField.document;
  const buttons = [
    { label: t.bulletList, Icon: List, onClick: on.onBullet },
    { label: t.quoteButton, Icon: Quote, onClick: on.onQuote },
    { label: t.tableButton, Icon: Table, onClick: on.onTable },
  ];
  return (
    <>
      <Select
        label={t.lineType}
        hideLabel
        title={t.lineType}
        value={kind}
        options={LINE_KINDS.map((value) => ({ value, label: t[value] }))}
        onChange={(value) => {
          const picked = LINE_KINDS.find((k) => k === value);
          if (picked) onKind(picked);
        }}
        className="min-h-7 w-auto px-1.5 py-0.5 text-[12.5px]"
      />
      {buttons.map(({ label, Icon, onClick }) => (
        <button
          key={label}
          type="button"
          className={TOOL}
          aria-label={label}
          title={label}
          onClick={onClick}
        >
          <Icon aria-hidden="true" size={14} />
        </button>
      ))}
      <Separator />
    </>
  );
}

type MarkdownToolbarProps = {
  blocks?: BlockTools | undefined;
  picking: boolean;
  onWrap: (mark: WrapMark) => void;
  onLink: () => void;
  className?: string;
};

export function MarkdownToolbar({
  blocks,
  picking,
  onWrap,
  onLink,
  className = "",
}: MarkdownToolbarProps) {
  const { tx } = useCatalog();
  const t = tx.markdownField;
  return (
    <div
      role="toolbar"
      aria-label={t.toolbar}
      className={`flex flex-wrap items-center gap-1 ${className}`}
    >
      {blocks && <BlockButtons {...blocks} />}
      <button
        type="button"
        className={`${TOOL} font-bold`}
        aria-label={t.bold}
        title={t.boldTitle}
        onClick={() => onWrap("**")}
      >
        {"B"}
      </button>
      <button
        type="button"
        className={`${TOOL} font-serif italic`}
        aria-label={t.italic}
        title={t.italicTitle}
        onClick={() => onWrap("_")}
      >
        {"I"}
      </button>
      {blocks && <Separator />}
      <button
        type="button"
        className={`${TOOL} text-accent ${picking ? "border-accent" : ""}`}
        title={blocks ? t.document.linkTitle : t.linkTitle}
        aria-expanded={picking}
        onClick={onLink}
      >
        <Link aria-hidden="true" size={13} />
        {blocks ? t.document.link : t.link}
      </button>
    </div>
  );
}
