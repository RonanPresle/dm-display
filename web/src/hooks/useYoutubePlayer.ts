import { useCallback, useEffect, useRef, useState } from "react";
import { loadYoutubeApi, type YtPlayer } from "../utils/youtubeApi";

const replay = (p: YtPlayer | null) => {
  if (!p) return;
  p.seekTo(0, true);
  p.playVideo();
};

type PlayerRefs = {
  player: YtPlayer | null;
  latest: string | null;
  loaded: string | null;
  loading: boolean;
  ready: boolean;
  dead: boolean;
  gen: number;
};

/** Why playback failed, translated by the music bar so it follows the Language. */
export type PlayerError = "playback" | "apiLoad";

export function useYoutubePlayer(videoId: string | null) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const r = useRef<PlayerRefs>({
    player: null,
    latest: null,
    loaded: null,
    loading: false,
    ready: false,
    dead: false,
    gen: 0,
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<PlayerError | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const s = r.current;
    s.dead = false;
    return () => {
      s.dead = true;
      s.gen++;
      s.ready = s.loading = false;
      s.player?.destroy();
      s.player = null;
    };
  }, []);
  const fail = (code: PlayerError) => {
    setError(code);
    setIsPlaying(false);
  };
  const loadId = useCallback((id: string) => {
    const s = r.current;
    s.loaded = id;
    setError(null);
    s.player?.loadVideoById(id);
  }, []);
  useEffect(() => {
    const s = r.current;
    s.latest = videoId;
    if (!videoId) {
      s.loaded = null;
      if (s.ready) s.player?.pauseVideo();
      return;
    }
    if (!containerRef.current) return;
    if (s.player) {
      if (s.ready && s.loaded !== videoId) loadId(videoId);
      return;
    }
    if (s.loading) return;
    s.loading = true;
    const gen = ++s.gen;
    loadYoutubeApi()
      .then((yt) => {
        if (gen !== s.gen) return;
        const id = s.latest;
        if (s.dead || !id || !containerRef.current) {
          s.loading = false;
          return;
        }
        s.loaded = id;
        const { PLAYING, PAUSED, ENDED } = yt.PlayerState;
        const onReady = () => {
          if (s.dead) return;
          s.ready = true;
          setIsReady(true);
          if (!s.latest) s.player?.pauseVideo();
          else if (s.latest !== s.loaded) loadId(s.latest);
        };
        const onStateChange = ({ data }: { data: number }) => {
          if (s.dead) return;
          if (data === PLAYING) {
            setIsPlaying(true);
            setError(null);
          } else if (data === PAUSED) setIsPlaying(false);
          else if (data === ENDED) replay(s.player);
        };
        const onError = () => !s.dead && fail("playback");
        s.player = new yt.Player(containerRef.current, {
          videoId: id,
          width: "100%",
          height: "100%",
          playerVars: { autoplay: 1, rel: 0 },
          events: { onReady, onStateChange, onError },
        });
      })
      .catch(() => {
        if (s.dead || gen !== s.gen) return;
        s.loading = false;
        fail("apiLoad");
      });
  }, [videoId, loadId, attempt]);
  const active = () =>
    r.current.ready && r.current.latest ? r.current.player : null;
  const togglePlay = useCallback(() => {
    const p = active();
    if (!p) return;
    if (isPlaying) p.pauseVideo();
    else p.playVideo();
  }, [isPlaying]);
  const restart = useCallback(() => replay(active()), []);
  const reload = useCallback(() => {
    const s = r.current;
    if (active() && s.latest) loadId(s.latest);
    else if (!s.player && !s.loading) {
      setError(null);
      setAttempt((n) => n + 1);
    }
  }, [loadId]);
  return {
    containerRef,
    isPlaying,
    isReady,
    error,
    togglePlay,
    restart,
    reload,
  };
}
