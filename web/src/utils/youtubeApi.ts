export interface YtPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  loadVideoById: (videoId: string) => void;
  destroy: () => void;
}
export interface YtPlayerOptions {
  videoId: string;
  width?: string | number;
  height?: string | number;
  playerVars?: Record<string, string | number>;
  events?: {
    onReady?: () => void;
    onStateChange?: (e: { data: number }) => void;
    onError?: (e: { data: number }) => void;
  };
}
export interface YtApi {
  Player: new (el: HTMLElement, opts: YtPlayerOptions) => YtPlayer;
  PlayerState: { ENDED: number; PLAYING: number; PAUSED: number };
}
declare global {
  interface Window {
    YT?: YtApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const API_SRC = "https://www.youtube.com/iframe_api";
export const YT_LOAD_TIMEOUT_MS = 15_000;
let pending: Promise<YtApi> | null = null;

export const resetYoutubeApiLoader = (): void => {
  pending = null;
};

export function loadYoutubeApi(): Promise<YtApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (pending) return pending;
  pending = new Promise<YtApi>((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    const s = document.createElement("script");
    const fail = () => {
      clearTimeout(timer);
      window.onYouTubeIframeAPIReady = prev;
      pending = null;
      s.remove();
      reject(new Error("Failed to load YouTube player"));
    };
    const timer = setTimeout(fail, YT_LOAD_TIMEOUT_MS);
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      if (!window.YT?.Player) return fail();
      clearTimeout(timer);
      resolve(window.YT);
    };
    s.src = API_SRC;
    s.async = true;
    s.onerror = fail;
    document.head.append(s);
  });
  return pending;
}
