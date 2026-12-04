import type { MusicTrack } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as playerHook from "../hooks/useYoutubePlayer";
import { MusicPlayer, type MusicPlayerProps } from "./MusicPlayer";

vi.mock("../hooks/useYoutubePlayer");

type PlayerResult = ReturnType<typeof playerHook.useYoutubePlayer>;
const mockPlayer = (overrides: Partial<PlayerResult> = {}) => {
  const result: PlayerResult = {
    containerRef: createRef<HTMLDivElement>(),
    isPlaying: false,
    isReady: false,
    error: null,
    togglePlay: vi.fn<() => void>(),
    restart: vi.fn<() => void>(),
    ...overrides,
  };
  vi.mocked(playerHook.useYoutubePlayer).mockReturnValue(result);
  return result;
};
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
  beforeEach(() => vi.clearAllMocks());

  it("renders empty state with disabled controls, loop indicator, and player container", () => {
    const player = mockPlayer();
    view();
    expect(playerHook.useYoutubePlayer).toHaveBeenCalledWith(null);
    const bar = screen.getByRole("region", { name: "Music player" });
    expect(bar).toHaveClass("fixed", "inset-x-0", "bottom-0", "z-30");
    expect(player.containerRef.current).toBe(
      within(bar).getByTestId("youtube-player"),
    );
    expect(within(bar).getByText("No track selected")).toBeVisible();
    expect(within(bar).getByText("Loop")).toBeVisible();
    expect(btn("Play")).toBeDisabled();
    expect(btn("Restart")).toBeDisabled();
    expect(within(bar).queryByRole("status")).not.toBeInTheDocument();
  });

  it("displays current track title and passes its videoId while keeping controls disabled until ready", () => {
    mockPlayer({ isReady: false });
    view({ currentTrack: track });
    expect(playerHook.useYoutubePlayer).toHaveBeenCalledWith("dQw4w9WgXcQ");
    expect(screen.getByText("Tavern Theme")).toBeVisible();
    expect(btn("Play")).toBeDisabled();
    expect(btn("Restart")).toBeDisabled();
  });

  it("enables Play/Pause and Restart when ready and invokes player controls", () => {
    const p1 = mockPlayer({ isReady: true, isPlaying: false });
    const { rerender } = view({ currentTrack: track });
    expect(btn("Play")).toBeEnabled();
    expect(btn("Restart")).toBeEnabled();
    fireEvent.click(btn("Play"));
    fireEvent.click(btn("Restart"));
    expect(p1.togglePlay).toHaveBeenCalledTimes(1);
    expect(p1.restart).toHaveBeenCalledTimes(1);
    const p2 = mockPlayer({ isReady: true, isPlaying: true });
    rerender(el({ currentTrack: track }));
    fireEvent.click(btn("Pause"));
    expect(p2.togglePlay).toHaveBeenCalledTimes(1);
  });

  it("displays inline loadError and playback error via role=status without role=alert", () => {
    mockPlayer({ error: "YouTube playback error" });
    const { rerender } = view({
      currentTrack: track,
      loadError: "Failed to load music",
    });
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Failed to load music");
    expect(status).toHaveClass("text-xs", "text-red-300");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    rerender(el({ currentTrack: track }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "YouTube playback error",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("opens and closes the track list via the protruding toggle button", () => {
    mockPlayer();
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
    mockPlayer();
    view({ tracks: [] });
    expect(screen.queryByRole("button", { name: /track list/i })).toBeNull();
  });

  it("calls onSelectTrack and closes the panel when a track is clicked", () => {
    mockPlayer();
    const onSelectTrack = vi.fn<(t: MusicTrack) => void>();
    view({ onSelectTrack });
    fireEvent.click(btn("Open track list"));
    fireEvent.click(screen.getByRole("button", { name: /Tavern Theme/ }));
    expect(onSelectTrack).toHaveBeenCalledWith(track);
    expect(screen.queryByRole("list", { name: "Music tracks" })).toBeNull();
    expect(btn("Open track list")).toHaveAttribute("aria-expanded", "false");
  });

  it("closes the track list and restores focus to toggle on Escape", () => {
    mockPlayer();
    view();
    const toggle = btn("Open track list");
    fireEvent.click(toggle);
    screen.getByRole("searchbox", { name: "Search tracks" }).focus();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("list", { name: "Music tracks" })).toBeNull();
    expect(toggle).toHaveFocus();
  });
});
