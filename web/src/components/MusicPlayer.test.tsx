import type { MusicTrack } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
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

  it("enables Play/Pause and Restart when ready and invokes player controls", () => {
    const p1 = mockPlayer({ isReady: true, isPlaying: false });
    const { rerender } = render(
      <MusicPlayer currentTrack={track} loadError={null} />,
    );
    const play = screen.getByRole("button", { name: "Play" });
    const restart = screen.getByRole("button", { name: "Restart" });
    expect(play).toBeEnabled();
    expect(restart).toBeEnabled();
    fireEvent.click(play);
    fireEvent.click(restart);
    expect(p1.togglePlay).toHaveBeenCalledTimes(1);
    expect(p1.restart).toHaveBeenCalledTimes(1);

    const p2 = mockPlayer({ isReady: true, isPlaying: true });
    rerender(<MusicPlayer currentTrack={track} loadError={null} />);
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(p2.togglePlay).toHaveBeenCalledTimes(1);
  });

  it("displays inline loadError and playback error via role=status without role=alert", () => {
    mockPlayer({ error: "YouTube playback error" });
    const { rerender } = render(
      <MusicPlayer currentTrack={track} loadError="Failed to load music" />,
    );
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Failed to load music");
    expect(status).toHaveClass("text-xs", "text-red-300");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    rerender(<MusicPlayer currentTrack={track} loadError={null} />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "YouTube playback error",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
