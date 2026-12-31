import type { ReactNode } from "react";
import { Button } from "./Button";
import { Input } from "./Input";
import { StableText } from "./StableText";

export type FilterBarSearch = {
  /** Stable id of the list, written as `data-search` so a shortcut can focus this search. */
  name: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
};

export type FilterBarProps = {
  title: string;
  search: FilterBarSearch;
  /** The filters this list offers (segmented control, selects), after the search. */
  controls?: ReactNode;
  /** True as soon as anything differs from the default, search included. */
  filtered: boolean;
  /** Resets the search and every control. */
  onClear: () => void;
  /** Already worded by the one count rule; pushed to the right. */
  count: string;
  /** The list's main action, after the count. */
  action?: ReactNode;
};

const EMPTY_CLS =
  "rounded-md border border-divider p-4 text-sm text-neutral-700";

/** The empty state of a list; with `onClear`, it offers `Effacer` next to the message. */
export function ListEmpty({
  message,
  onClear,
}: {
  message: string;
  onClear?: () => void;
}) {
  if (!onClear) return <p className={EMPTY_CLS}>{message}</p>;
  return (
    <div className={`${EMPTY_CLS} flex items-center gap-3`}>
      <p>{message}</p>
      <Button variant="ghost" onClick={onClear}>
        <StableText text={(c) => c.filterBar.clear} />
      </Button>
    </div>
  );
}

/**
 * The row at the top of a list. Slots in order: title, search, controls,
 * Effacer, count, action. Wraps on narrow widths; every control is 34px high.
 */
export function FilterBar({
  title,
  search,
  controls,
  filtered,
  onClear,
  count,
  action,
}: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <h2 className="mr-2 font-heading text-[26px] leading-tight font-(--font-heading-weight)">
        {title}
      </h2>
      <div className="w-full max-w-[300px] min-w-[180px] flex-1">
        <Input
          type="search"
          data-search={search.name}
          label={search.label}
          hideLabel
          placeholder={search.placeholder}
          value={search.value}
          onChange={search.onChange}
          className="min-h-[34px]! py-[5px]! text-[13px]!"
        />
      </div>
      {controls}
      {filtered && (
        <Button
          variant="ghost"
          className="h-[34px] text-[13px]"
          onClick={onClear}
        >
          <StableText text={(c) => c.filterBar.clear} />
        </Button>
      )}
      <span className="ml-auto text-[12.5px] text-text/70">{count}</span>
      {action}
    </div>
  );
}
