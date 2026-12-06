import { vi } from "vitest";
import {
  resetYoutubeApiLoader,
  type YtApi,
  type YtPlayerOptions,
} from "../utils/youtubeApi";

export const YT_STATE = { ENDED: 0, PLAYING: 1, PAUSED: 2 };

export const youtubeScripts = () =>
  document.head.querySelectorAll('script[src*="youtube.com/iframe_api"]');

class FakePlayer {
  playVideo = vi.fn<() => void>();
  pauseVideo = vi.fn<() => void>();
  seekTo = vi.fn<(s: number, a?: boolean) => void>();
  loadVideoById = vi.fn<(id: string) => void>();
  destroy = vi.fn<() => void>();
}
export type FakeYoutubePlayer = {
  p: FakePlayer;
  o: YtPlayerOptions;
  el: HTMLElement;
};

export function makeFakeYoutube() {
  const ps: FakeYoutubePlayer[] = [];
  class Player extends FakePlayer {
    constructor(el: HTMLElement, o: YtPlayerOptions) {
      super();
      ps.push({ p: this, o, el });
    }
  }
  const yt: YtApi = { Player, PlayerState: YT_STATE };
  return { yt, ps };
}

export function removeFakeYoutube() {
  resetYoutubeApiLoader();
  delete window.YT;
  delete window.onYouTubeIframeAPIReady;
  youtubeScripts().forEach((s) => s.remove());
}
