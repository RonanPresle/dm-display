import {
  type MissingTranslation,
  type TranslatedResource,
  type TranslationReport,
} from "@dm-display/shared";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useOverlay } from "../hooks/useOverlay";
import type { Catalog } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import { MarkdownReader } from "./MarkdownReader";
import { ResourceError } from "./ResourceError";
import { Button } from "./ui/Button";
import { Tag } from "./ui/Tag";

export type TranslationsDrawerProps = {
  report: TranslationReport;
  /** The `/api/translations` load error, shown above the report. */
  error: string | null;
  onClose: () => void;
};

type Filter = TranslatedResource | "all";

// Below the header: it fills the shell's content area, not the viewport.
const BACKDROP =
  "absolute inset-0 z-50 m-0 flex size-full max-h-none max-w-none justify-end border-0 bg-neutral-900/30 p-0";
const PANEL =
  "flex h-full w-[560px] max-w-full flex-col border-l border-divider bg-bg text-text shadow-(--shadow-lg)";

const resourceLabel = (tx: Catalog, resource: TranslatedResource) =>
  ({
    talents: tx.pages.talents,
    rules: tx.shell.rules,
    skills: tx.npcSheet.skills,
    npcs: tx.pages.npcs,
    illustrations: tx.pages.images,
  })[resource];

function CoverageRow(p: {
  label: string;
  translated: number;
  total: number;
  on: boolean;
  onSelect: () => void;
}) {
  const pct = p.total ? Math.round((p.translated / p.total) * 100) : 100;
  return (
    <button
      type="button"
      aria-pressed={p.on}
      onClick={p.onSelect}
      className={`grid cursor-pointer grid-cols-[96px_minmax(0,1fr)_72px] items-center gap-3 rounded-sm px-2 py-1.5 text-left text-[13px] ${p.on ? "bg-accent/10 shadow-[inset_0_0_0_1px_var(--color-accent)]" : ""}`}
    >
      <span className="font-semibold">{p.label}</span>{" "}
      <span
        aria-hidden
        className="h-1 overflow-hidden rounded-sm bg-neutral-200"
      >
        <span className="block h-full bg-accent" style={{ width: `${pct}%` }} />
      </span>
      <span className="text-right text-xs text-neutral-700 tabular-nums">
        {p.translated}
        {" / "}
        {p.total}
      </span>
    </button>
  );
}

/** The drawer follows no Reference: each reads as its label or id. */
const noReference = () => null;

function MissingItem({ item }: { item: MissingTranslation }) {
  const { tx } = useCatalog();
  return (
    <section
      aria-label={item.name}
      className="flex flex-col gap-1.5 border-b border-divider py-3"
    >
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <h3 className="font-heading text-[17px] leading-tight font-semibold">
          {item.name}
        </h3>
        <Tag variant="neutral">{resourceLabel(tx, item.resource)}</Tag>
        <code className="ml-auto font-mono text-[11px] text-neutral-700">
          {item.file}
        </code>
      </div>
      <ul className="space-y-1">
        {item.fields.map((f) => (
          <li
            key={f.path}
            className="grid grid-cols-[140px_minmax(0,1fr)] gap-2.5 text-[12.5px] leading-[1.45]"
          >
            <code className="font-mono text-[11.5px] [overflow-wrap:anywhere] text-accent-800">
              {f.path}
            </code>
            <div lang="fr" className="min-w-0 text-pretty text-neutral-800">
              <MarkdownReader
                content={f.fr}
                lang="fr"
                variant="run-in"
                renderReference={noReference}
                markUnresolved={false}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** French text with no English, per item, with coverage per resource (canvas Translations drawer). */
export function TranslationsDrawer({
  report,
  error,
  onClose,
}: TranslationsDrawerProps) {
  const { tx } = useCatalog();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const sum = (key: "translated" | "total") =>
    report.coverage.reduce((n, c) => n + c[key], 0);
  const missing = report.missing.filter(
    (m) => filter === "all" || m.resource === filter,
  );

  useEffect(() => {
    const prev = document.activeElement;
    dialogRef.current?.focus();
    return () => {
      if (prev instanceof HTMLElement && prev.isConnected) prev.focus();
    };
  }, []);

  useOverlay(true, onClose);

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- Escape is handled by the shell's Overlay stack
    <dialog
      ref={dialogRef}
      open
      aria-label={tx.translations.title}
      tabIndex={-1}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={BACKDROP}
    >
      <div className={PANEL}>
        <div className="flex flex-none items-center justify-between gap-3 border-b border-divider px-5 py-3.5">
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="font-heading text-2xl font-semibold">
              {tx.translations.title}
            </h2>
            <span className="text-xs text-neutral-700">
              {tx.translations.subtitle}
            </span>
          </div>
          <Button
            variant="icon"
            icon={X}
            aria-label={tx.translations.close}
            onClick={onClose}
            className="size-8 flex-none"
          />
        </div>
        <div className="flex flex-none flex-col gap-0.5 border-b border-divider px-5 py-3">
          <h3 className="mb-1.5 text-xs font-semibold text-neutral-700 uppercase">
            {tx.translations.coverage}
          </h3>
          <CoverageRow
            label={tx.translations.everything}
            translated={sum("translated")}
            total={sum("total")}
            on={filter === "all"}
            onSelect={() => setFilter("all")}
          />
          {report.coverage.map((c) => (
            <CoverageRow
              key={c.resource}
              label={resourceLabel(tx, c.resource)}
              translated={c.translated}
              total={c.total}
              on={filter === c.resource}
              onSelect={() => setFilter(c.resource)}
            />
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-1 pb-7">
          {error && (
            <div className="pt-3">
              <ResourceError message={tx.translations.unavailable(error)} />
            </div>
          )}
          {missing.length === 0 && (
            <p className="mt-3.5 text-[13px] text-neutral-700 italic">
              {tx.translations.allTranslated}
            </p>
          )}
          {missing.map((item) => (
            <MissingItem
              key={`${item.file}:${item.fields[0]?.path}`}
              item={item}
            />
          ))}
        </div>
      </div>
    </dialog>
  );
}
