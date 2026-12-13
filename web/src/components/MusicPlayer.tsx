import type { MusicTrack } from "@dm-display/shared";
import { useRef, useState } from "react";
import { useOverlay } from "../hooks/useOverlay";
import { useYoutubePlayer } from "../hooks/useYoutubePlayer";
import { useCatalog } from "../i18n/useCatalog";
import { MusicTrackList } from "./MusicTrackList";
import { StableText } from "./ui/StableText";

export type MusicPlayerProps = {
  tracks: MusicTrack[];
  activeWorld: string;
  currentTrack: MusicTrack | null;
  onSelectTrack: (track: MusicTrack) => void;
  loadError: string | null;
};

const BAR =
  "relative z-30 shrink-0 border-t border-slate-800 bg-slate-900/95 backdrop-blur";
const TOGGLE =
  "absolute -top-7 right-6 rounded-t-md border border-b-0 border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800";
const BTN =
  "rounded border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-100 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50";
const BADGE =
  "rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs text-slate-300";

export function MusicPlayer({
  tracks,
  activeWorld,
  currentTrack,
  onSelectTrack,
  loadError,
}: MusicPlayerProps) {
  const { tx } = useCatalog();
  const player = useYoutubePlayer(currentTrack?.videoId ?? null);
  const [listOpen, setListOpen] = useState(false);
  const [query, setQuery] = useState("");
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  useOverlay(listOpen, () => {
    setListOpen(false);
    toggleRef.current?.focus();
  });
  const handleSelect = (track: MusicTrack) => {
    if (track.id === currentTrack?.id && player.error) player.reload();
    onSelectTrack(track);
    setListOpen(false);
  };
  const disabled = !currentTrack || !player.isReady;
  const errorMessage =
    loadError ?? (player.error && tx.music.errors[player.error]);
  const hasTracks = tracks.length > 0;
  return (
    <section aria-label={tx.music.player} className={BAR}>
      {hasTracks && (
        <button
          ref={toggleRef}
          type="button"
          aria-expanded={listOpen}
          aria-label={listOpen ? tx.music.closeList : tx.music.openList}
          onClick={() => setListOpen((o) => !o)}
          className={TOGGLE}
        >
          <span aria-hidden="true">{listOpen ? "▼" : "▲"}</span>
        </button>
      )}
      {listOpen && hasTracks && (
        <MusicTrackList
          tracks={tracks}
          activeWorld={activeWorld}
          currentTrackId={currentTrack?.id ?? null}
          query={query}
          onQueryChange={setQuery}
          onSelect={handleSelect}
        />
      )}
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-6 py-2">
        <div
          data-testid="youtube-player"
          className="h-12 w-20 shrink-0 overflow-hidden rounded bg-slate-950"
        >
          {/* YT.Player replaces this inner node with its iframe. */}
          <div ref={player.containerRef} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-slate-100">
            {currentTrack ? currentTrack.title : tx.music.noTrack}
          </p>
          {errorMessage && (
            <output className="block truncate text-xs text-red-300">
              {errorMessage}
            </output>
          )}
        </div>
        <span className={BADGE}>
          <StableText text={(c) => c.music.loop} />
        </span>
        <button
          type="button"
          disabled={disabled}
          onClick={player.togglePlay}
          className={BTN}
        >
          <StableText
            text={(c) => (player.isPlaying ? c.music.pause : c.music.play)}
            reserve={[(c) => c.music.play, (c) => c.music.pause]}
          />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={player.restart}
          className={BTN}
        >
          <StableText text={(c) => c.music.restart} />
        </button>
      </div>
    </section>
  );
}
