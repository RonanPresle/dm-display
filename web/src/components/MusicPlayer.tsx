import type { MusicTrack, ValidationWarning } from "@dm-display/shared";
import { ChevronUp, Music, Pause, Play, RotateCcw } from "lucide-react";
import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { useOverlay } from "../hooks/useOverlay";
import { useYoutubePlayer } from "../hooks/useYoutubePlayer";
import { useCatalog } from "../i18n/useCatalog";
import { MusicTrackList } from "./MusicTrackList";
import { Button } from "./ui/Button";
import { StableText } from "./ui/StableText";
import { Tag } from "./ui/Tag";

/** What the shell asks the player, without rendering on each change. */
export type PlayerHandle = { isPlaying: () => boolean };

export type MusicPlayerProps = {
  ref: Ref<PlayerHandle>;
  tracks: MusicTrack[];
  activeWorld: string;
  currentTrack: MusicTrack | null;
  onSelectTrack: (track: MusicTrack) => void;
  loadError: string | null;
  worlds: readonly string[];
  warnings: readonly ValidationWarning[];
  onNewTrack: () => void;
  onEditTrack: (track: MusicTrack) => void;
};

const BAR = "relative z-30 shrink-0 border-t border-divider bg-surface";
const TOGGLE =
  "absolute -top-[27px] right-5 flex h-[27px] cursor-pointer items-center gap-1.5 rounded-t-md border border-b-0 border-divider bg-surface px-3 text-xs text-text";
const DANGER = "text-[var(--color-danger,#b3402a)]";

function TrackListToggle({
  ref,
  open,
  onToggle,
}: {
  ref: Ref<HTMLButtonElement>;
  open: boolean;
  onToggle: () => void;
}) {
  const { tx } = useCatalog();
  return (
    <button
      ref={ref}
      type="button"
      aria-expanded={open}
      aria-label={tx.music.list}
      onClick={onToggle}
      className={TOGGLE}
    >
      <ChevronUp
        aria-hidden="true"
        size={13}
        className={open ? "rotate-180" : ""}
      />
      <StableText text={(c) => c.music.tracks} />
    </button>
  );
}

function TrackInfo({
  track,
  isPlaying,
  errorMessage,
}: {
  track: MusicTrack | null;
  isPlaying: boolean;
  errorMessage: string | null;
}) {
  const { tx } = useCatalog();
  const state = isPlaying ? tx.music.playing : tx.music.paused;
  const subtitle = track
    ? `${track.world ?? tx.music.global} · ${state}`
    : tx.music.chooseTrack;
  return (
    <div className="min-w-0 flex-1">
      <p className="truncate font-heading text-[17px] font-semibold">
        {track ? track.title : tx.music.noTrack}
      </p>
      {errorMessage ? (
        <output className={`block truncate text-[11.5px] ${DANGER}`}>
          {errorMessage}
        </output>
      ) : (
        <p className="truncate text-[11.5px] text-neutral-700">{subtitle}</p>
      )}
    </div>
  );
}

export function MusicPlayer({
  ref,
  tracks,
  activeWorld,
  currentTrack,
  onSelectTrack,
  loadError,
  worlds,
  warnings,
  onNewTrack,
  onEditTrack,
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
  useImperativeHandle(ref, () => ({ isPlaying: () => player.isPlaying }), [
    player.isPlaying,
  ]);
  const handleSelect = (track: MusicTrack) => {
    if (track.id === currentTrack?.id && player.error) player.reload();
    onSelectTrack(track);
    setListOpen(false);
  };
  const disabled = !currentTrack || !player.isReady;
  const errorMessage =
    loadError ?? (player.error && tx.music.errors[player.error]);
  return (
    <section aria-label={tx.music.player} className={BAR}>
      {/* Shown with no track too: the list is where the first one is added. */}
      <TrackListToggle
        ref={toggleRef}
        open={listOpen}
        onToggle={() => setListOpen((o) => !o)}
      />
      {listOpen && (
        <MusicTrackList
          tracks={tracks}
          activeWorld={activeWorld}
          currentTrackId={currentTrack?.id ?? null}
          query={query}
          onQueryChange={setQuery}
          onSelect={handleSelect}
          worlds={worlds}
          warnings={warnings}
          onNew={onNewTrack}
          onEdit={onEditTrack}
        />
      )}
      <div className="flex items-center gap-3.5 px-5 py-2">
        <div
          data-testid="youtube-player"
          className="relative grid h-[42px] w-[72px] shrink-0 place-items-center overflow-hidden rounded-sm border border-divider bg-neutral-900"
        >
          {!currentTrack && (
            <Music
              data-testid="music-note"
              aria-hidden="true"
              size={18}
              className="text-accent-400"
            />
          )}
          {/* YT.Player replaces this inner node with its iframe. */}
          <div
            ref={player.containerRef}
            className="absolute inset-0 [&>iframe]:size-full"
          />
        </div>
        <TrackInfo
          track={currentTrack}
          isPlaying={player.isPlaying}
          errorMessage={errorMessage || null}
        />
        <Tag variant="outline">
          <StableText text={(c) => c.music.loop} />
        </Tag>
        <Button
          variant="secondary"
          icon={player.isPlaying ? Pause : Play}
          disabled={disabled}
          onClick={player.togglePlay}
        >
          <StableText
            text={(c) => (player.isPlaying ? c.music.pause : c.music.play)}
            reserve={[(c) => c.music.play, (c) => c.music.pause]}
          />
        </Button>
        <Button
          variant="secondary"
          icon={RotateCcw}
          disabled={disabled}
          onClick={player.restart}
        >
          <StableText text={(c) => c.music.restart} />
        </Button>
      </div>
    </section>
  );
}
