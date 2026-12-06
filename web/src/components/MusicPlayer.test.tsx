import type { MusicTrack } from "@dm-display/shared";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  makeFakeYoutube,
  removeFakeYoutube,
  YT_STATE,
  type FakeYoutubePlayer,
} from "../test/fakeYoutube";
import { MusicPlayer, type MusicPlayerProps } from "./MusicPlayer";

const track: MusicTrack = {
  id: "global:tavern",
  title: "Tavern Theme",
  videoId: "dQw4w9WgXcQ",
  world: null,
};
const btn = (name: string) => screen.getByRole("button", { name });
const el = (overrides: Partial<MusicPlayerProps> = {}) => (
  <MusicPlayer
    tracks={[track]}
    activeWorld=""
    currentTrack={null}
    onSelectTrack={vi.fn<(t: MusicTrack) => void>()}
    loadError={null}
    {...overrides}
  />
);
const view = (overrides: Partial<MusicPlayerProps> = {}) =>
  render(el(overrides));

describe("MusicPlayer", () => {
  let ps: FakeYoutubePlayer[];
  beforeEach(() => {
    const fake = makeFakeYoutube();
    window.YT = fake.yt;
    ps = fake.ps;
  });
  afterEach(removeFakeYoutube);
  const createdPlayer = async () => {
    await waitFor(() => expect(ps).toHaveLength(1));
    const [player] = ps;
    if (!player) throw new Error("No YouTube player was created");
    return player;
  };

  it("renders empty state with disabled controls, loop indicator, and player container", () => {
    view();
    const bar = screen.getByRole("region", { name: "Music player" });
    expect(bar).toHaveClass("fixed", "inset-x-0", "bottom-0", "z-30");
    expect(within(bar).getByTestId("youtube-player")).toBeInTheDocument();
    expect(ps).toHaveLength(0);
    expect(within(bar).getByText("No track selected")).toBeVisible();
    expect(within(bar).getByText("Loop")).toBeVisible();
    expect(btn("Play")).toBeDisabled();
    expect(btn("Restart")).toBeDisabled();
    expect(within(bar).queryByRole("status")).not.toBeInTheDocument();
  });

  it("displays current track title and loads its video while keeping controls disabled until ready", async () => {
    view({ currentTrack: track });
    const { o, iframe } = await createdPlayer();
    expect(o.videoId).toBe("dQw4w9WgXcQ");
    const frame = screen.getByTestId("youtube-player");
    expect(iframe.parentElement).toBe(frame);
    expect(frame).toHaveClass("h-12", "w-20", "shrink-0");
    expect(screen.getByText("Tavern Theme")).toBeVisible();
    expect(btn("Play")).toBeDisabled();
    expect(btn("Restart")).toBeDisabled();
  });

  it("enables Play/Pause and Restart when ready and drives the YouTube player", async () => {
    view({ currentTrack: track });
    const { p, o } = await createdPlayer();
    act(() => o.events?.onReady?.());
    expect(btn("Play")).toBeEnabled();
    expect(btn("Restart")).toBeEnabled();
    fireEvent.click(btn("Play"));
    expect(p.playVideo).toHaveBeenCalledTimes(1);
    fireEvent.click(btn("Restart"));
    expect(p.seekTo).toHaveBeenCalledWith(0, true);
    act(() => o.events?.onStateChange?.({ data: YT_STATE.PLAYING }));
    fireEvent.click(btn("Pause"));
    expect(p.pauseVideo).toHaveBeenCalledTimes(1);
  });

  it("displays inline loadError and playback error via role=status without role=alert", async () => {
    const { rerender } = view({
      currentTrack: track,
      loadError: "Failed to load music",
    });
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Failed to load music");
    expect(status).toHaveClass("text-xs", "text-red-300");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    rerender(el({ currentTrack: track }));
    const { o } = await createdPlayer();
    act(() => o.events?.onError?.({ data: 150 }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "YouTube playback error",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("opens and closes the track list via the protruding toggle button", () => {
    view();
    const toggle = btn("Open track list");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveTextContent("▲");
    expect(toggle).toHaveClass("absolute", "-top-7", "right-6");
    expect(screen.queryByRole("list", { name: "Music tracks" })).toBeNull();
    fireEvent.click(toggle);
    expect(btn("Close track list")).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveTextContent("▼");
    const list = screen.getByRole("list", { name: "Music tracks" });
    expect(list).toBeVisible();
    expect(
      list.compareDocumentPosition(screen.getByTestId("youtube-player")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    fireEvent.click(toggle);
    expect(btn("Open track list")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("list", { name: "Music tracks" })).toBeNull();
  });

  it("hides the track list toggle button when tracks is empty", () => {
    view({ tracks: [] });
    expect(screen.queryByRole("button", { name: /track list/i })).toBeNull();
  });

  it("calls onSelectTrack and closes the panel when a track is clicked", () => {
    const onSelectTrack = vi.fn<(t: MusicTrack) => void>();
    view({ onSelectTrack });
    fireEvent.click(btn("Open track list"));
    fireEvent.click(screen.getByRole("button", { name: /Tavern Theme/ }));
    expect(onSelectTrack).toHaveBeenCalledWith(track);
    expect(screen.queryByRole("list", { name: "Music tracks" })).toBeNull();
    expect(btn("Open track list")).toHaveAttribute("aria-expanded", "false");
  });

  it("closes the track list and restores focus to toggle on Escape", () => {
    view();
    const toggle = btn("Open track list");
    fireEvent.click(toggle);
    screen.getByRole("searchbox", { name: "Search tracks" }).focus();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("list", { name: "Music tracks" })).toBeNull();
    expect(toggle).toHaveFocus();
  });

  it("reloads the current track when it is picked again after an error", async () => {
    view({ currentTrack: track });
    const { p, o } = await createdPlayer();
    act(() => o.events?.onReady?.());
    act(() => o.events?.onError?.({ data: 150 }));
    fireEvent.click(btn("Open track list"));
    fireEvent.click(screen.getByRole("button", { name: /Tavern Theme/ }));
    expect(p.loadVideoById).toHaveBeenCalledWith(track.videoId);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("leaves the track list open when Escape belongs to a modal", () => {
    view();
    fireEvent.click(btn("Open track list"));
    const modal = document.createElement("dialog");
    modal.setAttribute("aria-modal", "true");
    document.body.append(modal);
    fireEvent.keyDown(window, { key: "Escape" });
    modal.remove();
    expect(screen.getByRole("list", { name: "Music tracks" })).toBeVisible();
    const handled = new KeyboardEvent("keydown", {
      key: "Escape",
      cancelable: true,
    });
    handled.preventDefault();
    act(() => void window.dispatchEvent(handled));
    expect(screen.getByRole("list", { name: "Music tracks" })).toBeVisible();
  });
});
