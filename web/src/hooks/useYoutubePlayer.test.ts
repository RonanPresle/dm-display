import { act, render, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as api from "../utils/youtubeApi";
import { useYoutubePlayer } from "./useYoutubePlayer";

const ST = { ENDED: 0, PLAYING: 1, PAUSED: 2 };
const scripts = () =>
  document.head.querySelectorAll('script[src*="youtube.com/iframe_api"]');
const makeYt = () => {
  const ps: { p: api.YtPlayer; o: api.YtPlayerOptions; el: HTMLElement }[] = [];
  class Player implements api.YtPlayer {
    playVideo = vi.fn<() => void>();
    pauseVideo = vi.fn<() => void>();
    seekTo = vi.fn<(s: number, a?: boolean) => void>();
    loadVideoById = vi.fn<(id: string) => void>();
    destroy = vi.fn<() => void>();
    constructor(el: HTMLElement, o: api.YtPlayerOptions) {
      ps.push({ p: this, o, el });
    }
  }
  return { yt: { Player, PlayerState: ST } as api.YtApi, ps };
};
const mount = (init: string | null) => {
  let state!: ReturnType<typeof useYoutubePlayer>;
  const Host = ({ id }: { id: string | null }) => {
    state = useYoutubePlayer(id);
    return createElement("div", { ref: state.containerRef });
  };
  const v = render(createElement(Host, { id: init }));
  const set = (id: string | null) => v.rerender(createElement(Host, { id }));
  return { c: () => state, set, unmount: v.unmount };
};
const clean = () => {
  api.resetYoutubeApiLoader();
  delete window.YT;
  delete window.onYouTubeIframeAPIReady;
  scripts().forEach((s) => s.remove());
};
afterEach(clean);

describe("useYoutubePlayer", () => {
  it("lazy-loads API, tracks playback/loop, and gates controls", async () => {
    const { yt, ps } = makeYt();
    const h = mount(null);
    expect(scripts()).toHaveLength(0);
    window.YT = yt;
    h.set("v1");
    await waitFor(() => expect(ps).toHaveLength(1));
    const { p, o, el } = ps[0]!;
    const pv = { autoplay: 1, loop: 1, playlist: "v1", rel: 0 };
    expect(el).toBe(h.c().containerRef.current);
    expect(o).toMatchObject({ videoId: "v1", playerVars: pv });
    h.c().togglePlay();
    expect(p.playVideo).not.toHaveBeenCalled();
    act(() => o.events?.onReady?.());
    h.c().togglePlay();
    expect(h.c().isReady).toBe(true);
    expect(p.playVideo).toHaveBeenCalledTimes(1);
    act(() => o.events?.onStateChange?.({ data: ST.PLAYING }));
    h.c().togglePlay();
    expect(h.c().isPlaying).toBe(true);
    expect(p.pauseVideo).toHaveBeenCalledOnce();
    act(() => o.events?.onStateChange?.({ data: ST.PAUSED }));
    expect(h.c().isPlaying).toBe(false);
    act(() => o.events?.onStateChange?.({ data: ST.ENDED }));
    expect(p.seekTo).toHaveBeenCalledWith(0, true);
    h.c().restart();
    h.set(null);
    h.c().restart();
    expect(p.seekTo).toHaveBeenCalledTimes(2);
  });
  it("surfaces errors, switches tracks, handles races, and destroys", async () => {
    const { yt, ps } = makeYt();
    const h = mount("v1");
    h.set("v2");
    act(() => {
      window.YT = yt;
      window.onYouTubeIframeAPIReady?.();
    });
    await waitFor(() => expect(ps).toHaveLength(1));
    expect(ps[0]?.o.videoId).toBe("v2");
    h.set("v3");
    act(() => ps[0]?.o.events?.onReady?.());
    expect(ps[0]?.p.loadVideoById).toHaveBeenCalledWith("v3");
    act(() => ps[0]?.o.events?.onError?.({ data: 150 }));
    expect(h.c().error).toBe("YouTube playback error");
    act(() => ps[0]?.o.events?.onStateChange?.({ data: ST.PLAYING }));
    expect(h.c().error).toBeNull();
    h.set("v4");
    expect(ps[0]?.p.loadVideoById).toHaveBeenCalledWith("v4");
    h.unmount();
    expect(ps[0]?.p.destroy).toHaveBeenCalledOnce();
    clean();
    const h2 = mount("v1");
    act(() => void scripts()[0]?.dispatchEvent(new Event("error")));
    await waitFor(() => expect(h2.c().error).toMatch(/Failed to load/));
  });
});
