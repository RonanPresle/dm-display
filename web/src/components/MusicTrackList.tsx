import type { MusicTrack } from "@dm-display/shared";
import type { KeyboardEvent } from "react";
import { useCatalog } from "../i18n/useCatalog";
import { filterAndSortTracks } from "../utils/musicSearch";
import { Input } from "./ui/Input";
import { Tag } from "./ui/Tag";

export type MusicTrackListProps = {
  tracks: MusicTrack[];
  activeWorld: string;
  currentTrackId: string | null;
  query: string;
  onQueryChange: (q: string) => void;
  onSelect: (track: MusicTrack) => void;
};

const ROW =
  "flex w-full cursor-pointer items-center gap-2 rounded-sm border-0 px-2 py-[5px] text-left text-[13px]";

export function MusicTrackList(p: MusicTrackListProps) {
  const { tx, language } = useCatalog();
  const visible = filterAndSortTracks(
    p.tracks,
    p.activeWorld,
    p.query,
    language,
  );
  const total = filterAndSortTracks(
    p.tracks,
    p.activeWorld,
    "",
    language,
  ).length;
  const trimmed = p.query.trim();
  // A non-empty search takes Escape to clear itself; the list closes on the next one.
  const clearOnEscape = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !p.query) return;
    e.stopPropagation();
    e.preventDefault();
    p.onQueryChange("");
  };
  return (
    <div className="flex flex-col gap-1.5 border-b border-divider px-5 py-2.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <h3 className="mr-2 font-heading text-[22px]">{tx.music.tracks}</h3>
        <div className="w-full max-w-[420px] min-w-[180px] flex-1">
          <Input
            type="search"
            data-search="tracks"
            label={tx.music.search}
            hideLabel
            placeholder={tx.music.searchPlaceholder}
            value={p.query}
            onChange={p.onQueryChange}
            onKeyDown={clearOnEscape}
            className="min-h-[34px]! py-[5px]! text-[13px]!"
          />
        </div>
        <span className="ml-auto text-[12.5px] text-text/70">
          {tx.music.count(visible.length, total)}
        </span>
      </div>
      {visible.length === 0 ? (
        <p className="my-0.5 text-[13px] text-neutral-700 italic">
          {trimmed ? tx.music.noMatch(trimmed) : tx.music.noTrackWorld}
        </p>
      ) : (
        <ul
          aria-label={tx.music.list}
          className="grid max-h-[160px] grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-x-4 gap-y-0.5 overflow-y-auto"
        >
          {visible.map((t) => {
            const active = t.id === p.currentTrackId;
            return (
              <li key={t.id} className="contents">
                <button
                  type="button"
                  aria-current={active ? "true" : undefined}
                  onClick={() => p.onSelect(t)}
                  className={`${ROW} ${active ? "bg-accent/12 text-accent-800" : "bg-transparent text-text"}`}
                >
                  <span className="min-w-0 flex-1 truncate">{t.title}</span>
                  <Tag variant="neutral" compact>
                    {t.world ?? tx.music.global}
                  </Tag>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
