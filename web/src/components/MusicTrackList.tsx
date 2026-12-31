import type { MusicTrack, ValidationWarning } from "@dm-display/shared";
import { Pencil } from "lucide-react";
import type { KeyboardEvent } from "react";
import { useCatalog } from "../i18n/useCatalog";
import { filterAndSortTracks } from "../utils/musicSearch";
import { ALL_WORLDS } from "../utils/pages";
import { readOnlyLists } from "../utils/trackScope";
import { TrackListNotice } from "./TrackListNotice";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Tag } from "./ui/Tag";

export type MusicTrackListProps = {
  tracks: MusicTrack[];
  activeWorld: string;
  currentTrackId: string | null;
  query: string;
  onQueryChange: (q: string) => void;
  onSelect: (track: MusicTrack) => void;
  /** Every World, to tell whether any list still takes a new track. */
  worlds: readonly string[];
  /** The warnings of the track list, which make a scope read-only. */
  warnings: readonly ValidationWarning[];
  onNew: () => void;
  onEdit: (track: MusicTrack) => void;
};

const ROW =
  "flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-sm border-0 px-2 py-[5px] text-left text-[13px]";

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
  const inView = p.activeWorld === ALL_WORLDS ? p.worlds : [p.activeWorld];
  const readOnly = readOnlyLists([null, ...inView], p.warnings);
  const scopes = [null, ...p.worlds];
  const noneWritable =
    readOnlyLists(scopes, p.warnings).length === scopes.length;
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
        <Button variant="primary" onClick={p.onNew} disabled={noneWritable}>
          {tx.trackEditor.new}
        </Button>
      </div>
      {readOnly.map((list) => (
        <TrackListNotice key={list.path} list={list} />
      ))}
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
            const locked = readOnly.some((list) => list.world === t.world);
            const edit = tx.trackEditor.edit(t.title);
            return (
              <li
                key={t.id}
                className={`flex items-center gap-0.5 rounded-sm ${active ? "bg-accent/12" : ""}`}
              >
                <button
                  type="button"
                  aria-current={active ? "true" : undefined}
                  onClick={() => p.onSelect(t)}
                  className={`${ROW} bg-transparent ${active ? "text-accent-800" : "text-text"}`}
                >
                  <span className="min-w-0 flex-1 truncate">{t.title}</span>
                  <Tag variant="neutral" compact>
                    {t.world ?? tx.music.global}
                  </Tag>
                </button>
                <Button
                  variant="icon"
                  icon={Pencil}
                  aria-label={edit}
                  title={edit}
                  disabled={locked}
                  onClick={() => p.onEdit(t)}
                  className="mr-[3px] size-7 flex-none"
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
