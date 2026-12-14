import type { MusicTrack } from "@dm-display/shared";
import { useCatalog } from "../i18n/useCatalog";
import { filterAndSortTracks } from "../utils/musicSearch";

export type MusicTrackListProps = {
  tracks: MusicTrack[];
  activeWorld: string;
  currentTrackId: string | null;
  query: string;
  onQueryChange: (q: string) => void;
  onSelect: (track: MusicTrack) => void;
};

const INPUT =
  "flex-1 rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none";
const CLEAR =
  "rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs text-slate-200 hover:bg-slate-700";
const ROW =
  "flex w-full items-center justify-between gap-2 rounded px-2.5 py-1.5 text-left text-xs hover:bg-slate-800";
const BADGE =
  "shrink-0 rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300";

export function MusicTrackList(p: MusicTrackListProps) {
  const { tx, language } = useCatalog();
  const visible = filterAndSortTracks(
    p.tracks,
    p.activeWorld,
    p.query,
    language,
  );
  const trimmed = p.query.trim();
  return (
    <div className="border-b border-slate-800">
      <div className="mx-auto max-w-6xl space-y-2 px-6 py-2">
        <div className="flex items-center gap-2">
          <input
            type="search"
            aria-label={tx.music.search}
            placeholder={tx.music.searchPlaceholder}
            value={p.query}
            onChange={(e) => p.onQueryChange(e.target.value)}
            className={INPUT}
          />
          {p.query && (
            <button
              type="button"
              onClick={() => p.onQueryChange("")}
              className={CLEAR}
            >
              {tx.music.clear}
            </button>
          )}
        </div>
        {visible.length === 0 ? (
          <p className="py-2 text-xs text-slate-400">
            {trimmed ? tx.music.noMatch(trimmed) : tx.music.noTrackWorld}
          </p>
        ) : (
          <ul
            aria-label={tx.music.list}
            className="max-h-60 space-y-1 overflow-y-auto"
          >
            {visible.map((t) => {
              const active = t.id === p.currentTrackId;
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    aria-current={active ? "true" : undefined}
                    onClick={() => p.onSelect(t)}
                    className={`${ROW} ${active ? "bg-slate-800 text-amber-300" : "text-slate-100"}`}
                  >
                    <span className="truncate">{t.title}</span>
                    <span className={BADGE}>{t.world ?? tx.music.global}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
