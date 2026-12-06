import { act, render, waitFor } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
  makeFakeYoutube as makeYt,
  removeFakeYoutube,
  YT_STATE as ST,
  youtubeScripts as scripts,
} from "../test/fakeYoutube";
import { useYoutubePlayer } from "./useYoutubePlayer";

const mount = (init: string | null) => {
  let state!: ReturnType<typeof useYoutubePlayer>;
  const Host = ({ id }: { id: string | null }) => {
    state = useYoutubePlayer(id);
    // YT.Player replaces the ref node, so React must own only its parent.
    return createElement(
      "div",
      null,
      createElement("div", { ref: state.containerRef }),
    );
  };
  const v = render(createElement(Host, { id: init }));
  const set = (id: string | null) => v.rerender(createElement(Host, { id }));
  return { c: () => state, set, unmount: v.unmount };
};
const clean = removeFakeYoutube;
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
    const pv = { autoplay: 1, rel: 0 };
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
    expect(p.pauseVideo.mock.contexts[0]).toBe(p);
    expect(p.playVideo.mock.contexts[0]).toBe(p);
    act(() => o.events?.onStateChange?.({ data: ST.PAUSED }));
    expect(h.c().isPlaying).toBe(false);
    act(() => o.events?.onStateChange?.({ data: ST.ENDED }));
    expect(p.seekTo).toHaveBeenCalledWith(0, true);
    h.c().restart();
    h.set(null);
    expect(p.pauseVideo).toHaveBeenCalledTimes(2);
    h.c().restart();
    expect(p.seekTo).toHaveBeenCalledTimes(2);
    h.set("v1");
    expect(p.loadVideoById).toHaveBeenCalledWith("v1");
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
    act(() => h.c().reload());
    expect(ps[0]?.p.loadVideoById).toHaveBeenCalledTimes(2);
    expect(h.c().error).toBeNull();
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
    act(() => h2.c().reload());
    expect(h2.c().error).toBeNull();
    expect(scripts()).toHaveLength(1);
  });
  it("creates a single player under StrictMode", async () => {
    const { yt, ps } = makeYt();
    let ref!: ReturnType<typeof useYoutubePlayer>["containerRef"];
    const Host = () => {
      ref = useYoutubePlayer("v1").containerRef;
      return createElement("div", null, createElement("div", { ref }));
    };
    render(createElement(StrictMode, null, createElement(Host)));
    act(() => {
      window.YT = yt;
      window.onYouTubeIframeAPIReady?.();
    });
    await waitFor(() => expect(ps).toHaveLength(1));
    await act(() => Promise.resolve());
    expect(ps).toHaveLength(1);
    expect(ps[0]?.el).toBe(ref.current);
  });
  it("pauses on ready when the track was cleared during start-up", async () => {
    const { yt, ps } = makeYt();
    window.YT = yt;
    const h = mount("v1");
    await waitFor(() => expect(ps).toHaveLength(1));
    h.set(null);
    act(() => ps[0]?.o.events?.onReady?.());
    expect(ps[0]?.p.pauseVideo).toHaveBeenCalledOnce();
  });
});
