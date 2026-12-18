import { afterEach, describe, expect, it, vi } from "vitest";
import { createFakeTimers } from "../test/fakeTimers";
import {
  loadYoutubeApi,
  resetYoutubeApiLoader,
  YT_LOAD_TIMEOUT_MS,
  type YtApi,
} from "./youtubeApi";

const YT_SRC = "https://www.youtube.com/iframe_api";
const scripts = () =>
  document.head.querySelectorAll<HTMLScriptElement>(`script[src="${YT_SRC}"]`);
const fakeYt = (): YtApi => ({
  Player: class {} as unknown as YtApi["Player"],
  PlayerState: { ENDED: 0, PLAYING: 1, PAUSED: 2 },
});
const fireReady = (yt: YtApi) => {
  window.YT = yt;
  window.onYouTubeIframeAPIReady?.();
};

afterEach(() => {
  resetYoutubeApiLoader();
  delete window.YT;
  delete window.onYouTubeIframeAPIReady;
  scripts().forEach((s) => s.remove());
});

describe("loadYoutubeApi", () => {
  it("resolves immediately when window.YT.Player already exists", async () => {
    const yt = fakeYt();
    window.YT = yt;
    await expect(loadYoutubeApi()).resolves.toBe(yt);
    expect(scripts()).toHaveLength(0);
  });

  it("injects async script, preserves existing ready callback, and resolves", async () => {
    const yt = fakeYt();
    const prev = vi.fn<() => void>();
    window.onYouTubeIframeAPIReady = prev;
    const p = loadYoutubeApi();
    expect(scripts()[0]?.async).toBe(true);
    fireReady(yt);
    await expect(p).resolves.toBe(yt);
    expect(prev).toHaveBeenCalledOnce();
  });

  it("deduplicates concurrent calls and injects the script once", async () => {
    const yt = fakeYt();
    const [p1, p2] = [loadYoutubeApi(), loadYoutubeApi()];
    expect(p1).toBe(p2);
    expect(scripts()).toHaveLength(1);
    fireReady(yt);
    await expect(p1).resolves.toBe(yt);
  });

  it("resets cache and rejects on script error so retries can succeed", async () => {
    const p1 = loadYoutubeApi();
    expect(scripts()[0]?.onerror).toBeTypeOf("function");
    scripts()[0]?.dispatchEvent(new Event("error"));
    await expect(p1).rejects.toThrow("Failed to load YouTube player");
    const yt = fakeYt();
    const p2 = loadYoutubeApi();
    expect(p2).not.toBe(p1);
    fireReady(yt);
    await expect(p2).resolves.toBe(yt);
  });

  it("rejects and allows a retry when the API never becomes ready", async () => {
    const timers = createFakeTimers();
    const p1 = loadYoutubeApi(timers);
    const stalled = scripts()[0];
    window.YT = { loading: 1 } as unknown as YtApi;
    timers.advance(YT_LOAD_TIMEOUT_MS);
    await expect(p1).rejects.toThrow("Failed to load YouTube player");
    expect(scripts()).toHaveLength(0);
    expect(window.YT).toBeUndefined();
    const p2 = loadYoutubeApi();
    expect(p2).not.toBe(p1);
    stalled?.dispatchEvent(new Event("error"));
    expect(loadYoutubeApi()).toBe(p2);
    fireReady(fakeYt());
    await expect(p2).resolves.toBeDefined();
  });

  it("rejects when the ready callback fires without YT.Player", async () => {
    const p = loadYoutubeApi();
    window.onYouTubeIframeAPIReady?.();
    await expect(p).rejects.toThrow("Failed to load YouTube player");
  });
});
