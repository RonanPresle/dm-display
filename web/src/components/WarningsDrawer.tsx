import type { ValidationWarning } from "@dm-display/shared";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { useOverlay } from "../hooks/useOverlay";
import { translateError } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import { groupWarnings } from "../utils/warningGroups";
import { Button } from "./ui/Button";

export type WarningsDrawerProps = {
  warnings: ValidationWarning[];
  onClose: () => void;
};

// Below the header: it fills the shell's content area, not the viewport.
const BACKDROP =
  "absolute inset-0 z-50 m-0 flex size-full max-h-none max-w-none justify-end border-0 bg-neutral-900/30 p-0";
const PANEL =
  "flex h-full w-[520px] max-w-full flex-col border-l border-divider bg-bg text-text shadow-(--shadow-lg)";

/** The data warnings of every resource, one group per file (canvas Warnings drawer). */
export function WarningsDrawer({ warnings, onClose }: WarningsDrawerProps) {
  const { tx } = useCatalog();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const groups = groupWarnings(warnings);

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
      aria-label={tx.warnings.title}
      tabIndex={-1}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={BACKDROP}
    >
      <div className={PANEL}>
        <div className="flex flex-none items-center justify-between gap-3 border-b border-divider px-5 py-3.5">
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="font-heading text-2xl font-semibold">
              {tx.warnings.title}
            </h2>
            <span className="text-xs text-neutral-700">
              {tx.warnings.summary(warnings.length, groups.length)}
            </span>
          </div>
          <Button
            variant="icon"
            icon={X}
            aria-label={tx.warnings.close}
            onClick={onClose}
            className="size-8 flex-none"
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-1 pb-7">
          {groups.map((group) => (
            <section
              key={group.path}
              aria-label={group.path}
              className="flex flex-col gap-1.5 border-b border-divider py-3"
            >
              <code className="font-mono text-xs [overflow-wrap:anywhere] text-accent-800">
                {group.path}
              </code>
              <ul className="space-y-1 text-[13px] leading-[1.45]">
                {group.warnings.map((w, i) => (
                  // Two warnings may share code and params (one per bad entry).
                  <li
                    key={i}
                    className="grid grid-cols-[14px_minmax(0,1fr)] before:text-accent before:content-['·']"
                  >
                    <span className="text-pretty">
                      {translateError(tx, w.code, w.params)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </dialog>
  );
}
