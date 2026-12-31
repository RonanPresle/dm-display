import { TriangleAlert } from "lucide-react";
import { translateError } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import type { ReadOnlyList } from "../utils/trackScope";

/** Why a scope's track list is read-only, with its warnings (canvas). */
export function TrackListNotice({ list }: { list: ReadOnlyList }) {
  const { tx } = useCatalog();
  return (
    <output className="flex flex-none items-start gap-3 bg-[color-mix(in_srgb,var(--color-accent)_10%,var(--color-bg))] px-3.5 pt-3 pb-2.5 shadow-[inset_0_3px_0_var(--color-accent)]">
      <TriangleAlert
        aria-hidden="true"
        size={22}
        strokeWidth={1.7}
        className="flex-none text-accent"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <strong className="text-[14px] leading-[1.35]">
          {tx.trackEditor.readOnly(list.world ?? tx.music.global)}
        </strong>
        <span className="text-[12.5px] text-neutral-700">
          {tx.trackEditor.readOnlyFix}
        </span>
        <code className="font-mono text-xs wrap-anywhere text-accent-800">
          {list.path}
        </code>
        <ul className="text-[13px] leading-[1.45]">
          {list.warnings.map((w, i) => (
            <li key={i} className="grid grid-cols-[14px_minmax(0,1fr)]">
              <span aria-hidden="true" className="text-accent">
                {"·"}
              </span>
              <span>{translateError(tx, w.code, w.params)}</span>
            </li>
          ))}
        </ul>
      </div>
    </output>
  );
}
