import { vi } from "vitest";
import {
  resetYoutubeApiLoader,
  type YtApi,
  type YtPlayerOptions,
} from "../utils/youtubeApi";

export const YT_STATE = { ENDED: 0, PLAYING: 1, PAUSED: 2 };

export const youtubeScripts = () =>
  document.head.querySelectorAll('script[src*="youtube.com/iframe_api"]');

// Faithful to two YT.Player traits that hide bugs from plain closures:
// its methods need the player as `this`, and its constructor replaces the
// element it is given with an <iframe>.
function method<A extends unknown[]>() {
  return vi.fn<(this: unknown, ...args: A) => void>(function (this: unknown) {
    if (!(this instanceof FakePlayer))
      throw new TypeError("YT.Player method called without its player");
  });
}
class FakePlayer {
  playVideo = method<[]>();
  pauseVideo = method<[]>();
  seekTo = method<[s: number, a?: boolean]>();
  loadVideoById = method<[id: string]>();
  destroy = method<[]>();
}
export type FakeYoutubePlayer = {
  p: FakePlayer;
  o: YtPlayerOptions;
  el: HTMLElement;
  iframe: HTMLIFrameElement;
};

export function makeFakeYoutube() {
  const ps: FakeYoutubePlayer[] = [];
  class Player extends FakePlayer {
    constructor(el: HTMLElement, o: YtPlayerOptions) {
      super();
      const iframe = document.createElement("iframe");
      el.replaceWith(iframe);
      ps.push({ p: this, o, el, iframe });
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
