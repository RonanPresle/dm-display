import type { MusicTrack } from "@dm-display/shared";
import { useYoutubePlayer } from "../hooks/useYoutubePlayer";

export type MusicPlayerProps = {
  currentTrack: MusicTrack | null;
  loadError: string | null;
};

const BAR =
  "fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-900/95 backdrop-blur";
const BTN =
  "rounded border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-100 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50";

export function MusicPlayer({ currentTrack, loadError }: MusicPlayerProps) {
  const {
    containerRef,
    isPlaying,
    isReady,
    error: playerError,
    togglePlay,
    restart,
  } = useYoutubePlayer(currentTrack?.videoId ?? null);
  const disabled = !currentTrack || !isReady;
  const errorMessage = loadError ?? playerError;
  return (
    <section aria-label="Music player" className={BAR}>
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-6 py-2">
        <div
          ref={containerRef}
          data-testid="youtube-player"
          className="h-12 w-20 shrink-0 overflow-hidden rounded bg-slate-950"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-slate-100">
            {currentTrack ? currentTrack.title : "No track selected"}
          </p>
          {errorMessage && (
            <p role="status" className="truncate text-xs text-red-300">
              {errorMessage}
            </p>
          )}
        </div>
        <span className="rounded-full border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
          Loop
        </span>
        <button
          type="button"
          disabled={disabled}
          onClick={togglePlay}
          className={BTN}
        >
          {isPlaying ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={restart}
          className={BTN}
        >
          Restart
        </button>
      </div>
    </section>
  );
}
