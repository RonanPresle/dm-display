import type { MusicTrack } from "@dm-display/shared";
import { useEffect, useRef, useState } from "react";
import { useYoutubePlayer } from "../hooks/useYoutubePlayer";
import { MusicTrackList } from "./MusicTrackList";

export type MusicPlayerProps = {
  tracks: MusicTrack[];
  activeWorld: string;
  currentTrack: MusicTrack | null;
  onSelectTrack: (track: MusicTrack) => void;
  loadError: string | null;
};

const BAR =
  "fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-900/95 backdrop-blur";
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
  const player = useYoutubePlayer(currentTrack?.videoId ?? null);
  const [listOpen, setListOpen] = useState(false);
  const [query, setQuery] = useState("");
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!listOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      setListOpen(false);
      toggleRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listOpen]);
  const handleSelect = (track: MusicTrack) => {
    if (track.id === currentTrack?.id && player.error) player.reload();
    onSelectTrack(track);
    setListOpen(false);
  };
  const disabled = !currentTrack || !player.isReady;
  const errorMessage = loadError ?? player.error;
  const hasTracks = tracks.length > 0;
  return (
    <section aria-label="Music player" className={BAR}>
      {hasTracks && (
        <button
          ref={toggleRef}
          type="button"
          aria-expanded={listOpen}
          aria-label={listOpen ? "Close track list" : "Open track list"}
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
            {currentTrack ? currentTrack.title : "No track selected"}
          </p>
          {errorMessage && (
            <output className="block truncate text-xs text-red-300">
              {errorMessage}
            </output>
          )}
        </div>
        <span className={BADGE}>Loop</span>
        <button
          type="button"
          disabled={disabled}
          onClick={player.togglePlay}
          className={BTN}
        >
          {player.isPlaying ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={player.restart}
          className={BTN}
        >
          Restart
        </button>
      </div>
    </section>
  );
}
