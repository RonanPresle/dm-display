import type { MusicTrack } from "@dm-display/shared";
import { render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as playerHook from "../hooks/useYoutubePlayer";
import { MusicPlayer } from "./MusicPlayer";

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

describe("MusicPlayer", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renders empty state with disabled controls, loop indicator, and player container", () => {
    const player = mockPlayer();
    render(<MusicPlayer currentTrack={null} loadError={null} />);
    expect(playerHook.useYoutubePlayer).toHaveBeenCalledWith(null);
    const bar = screen.getByRole("region", { name: "Music player" });
    expect(bar).toHaveClass("fixed", "inset-x-0", "bottom-0", "z-30");
    const yt = within(bar).getByTestId("youtube-player");
    expect(player.containerRef.current).toBe(yt);
    expect(within(bar).getByText("No track selected")).toBeVisible();
    expect(within(bar).getByText("Loop")).toBeVisible();
    expect(within(bar).getByRole("button", { name: "Play" })).toBeDisabled();
    expect(within(bar).getByRole("button", { name: "Restart" })).toBeDisabled();
    expect(within(bar).queryByRole("status")).not.toBeInTheDocument();
  });

  it("displays current track title and passes its videoId while keeping controls disabled until ready", () => {
    mockPlayer({ isReady: false });
    render(<MusicPlayer currentTrack={track} loadError={null} />);
    expect(playerHook.useYoutubePlayer).toHaveBeenCalledWith("dQw4w9WgXcQ");
    expect(screen.getByText("Tavern Theme")).toBeVisible();
    expect(screen.getByRole("button", { name: "Play" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Restart" })).toBeDisabled();
  });
});
