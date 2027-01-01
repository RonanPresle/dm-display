import { createRef } from "react";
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
import { LanguageContext } from "../i18n/useCatalog";
import {
  MusicPlayer,
  type MusicPlayerProps,
  type PlayerHandle,
} from "./MusicPlayer";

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
    worlds={["eldoria"]}
    warnings={[]}
    onNewTrack={vi.fn<() => void>()}
    onEditTrack={vi.fn<(t: MusicTrack) => void>()}
    ref={null}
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
    const bar = screen.getByRole("region", { name: "Lecteur de musique" });
    expect(within(bar).getByTestId("youtube-player")).toBeInTheDocument();
    expect(ps).toHaveLength(0);
    expect(within(bar).getByText("Aucune piste")).toBeVisible();
    expect(within(bar).getByText("Choisissez une piste")).toBeVisible();
    expect(within(bar).getByTestId("music-note")).toBeVisible();
    expect(within(bar).getByText("Boucle")).toBeVisible();
    expect(
      within(bar).queryByRole("button", { name: "Boucle" }),
    ).not.toBeInTheDocument();
    expect(within(bar).queryByRole("switch")).not.toBeInTheDocument();
    expect(btn("Lecture")).toBeDisabled();
    expect(btn("Recommencer")).toBeDisabled();
    expect(within(bar).queryByRole("status")).not.toBeInTheDocument();
  });

  it("displays current track title and loads its video while keeping controls disabled until ready", async () => {
    view({ currentTrack: track });
    const { o, iframe } = await createdPlayer();
    expect(o.videoId).toBe("dQw4w9WgXcQ");
    const frame = screen.getByTestId("youtube-player");
    expect(iframe.parentElement).toBe(frame);
    expect(frame).toHaveClass("h-[42px]", "w-[72px]", "shrink-0", "border");
    expect(screen.queryByTestId("music-note")).not.toBeInTheDocument();
    expect(screen.getByText("Tavern Theme")).toBeVisible();
    expect(screen.getByText("Global · en pause")).toBeVisible();
    expect(btn("Lecture")).toBeDisabled();
    expect(btn("Recommencer")).toBeDisabled();
  });

  it("enables Play/Pause and Restart when ready and drives the YouTube player", async () => {
    view({ currentTrack: track });
    const { p, o } = await createdPlayer();
    act(() => o.events?.onReady?.());
    expect(btn("Lecture")).toBeEnabled();
    expect(btn("Recommencer")).toBeEnabled();
    fireEvent.click(btn("Lecture"));
    expect(p.playVideo).toHaveBeenCalledTimes(1);
    fireEvent.click(btn("Recommencer"));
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
    expect(status).toHaveClass("text-[var(--color-danger,#b3402a)]");
    expect(screen.queryByText("Global · en pause")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    rerender(el({ currentTrack: track }));
    const { o } = await createdPlayer();
    act(() => o.events?.onError?.({ data: 150 }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Erreur de lecture YouTube",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("opens and closes the track list via the protruding toggle button", () => {
    view();
    const toggle = btn("Liste des pistes");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveTextContent("Pistes");
    expect(toggle).toHaveClass("absolute");
    expect(screen.queryByRole("list", { name: "Liste des pistes" })).toBeNull();
    fireEvent.click(toggle);
    expect(btn("Liste des pistes")).toHaveAttribute("aria-expanded", "true");
    const list = screen.getByRole("list", { name: "Liste des pistes" });
    expect(list).toBeVisible();
    expect(
      list.compareDocumentPosition(screen.getByTestId("youtube-player")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    fireEvent.click(toggle);
    expect(btn("Liste des pistes")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("list", { name: "Liste des pistes" })).toBeNull();
  });

  it("names the subtitle after the track's world and the playing state", async () => {
    view({ currentTrack: { ...track, world: "eldoria" } });
    expect(screen.getByText("eldoria · en pause")).toBeVisible();
    const { o } = await createdPlayer();
    act(() => o.events?.onReady?.());
    act(() => o.events?.onStateChange?.({ data: YT_STATE.PLAYING }));
    expect(screen.getByText("eldoria · en lecture")).toBeVisible();
  });

  it("tells its ref whether it is playing", async () => {
    const ref = createRef<PlayerHandle>();
    view({ currentTrack: track, ref });
    expect(ref.current?.isPlaying()).toBe(false);
    const { o } = await createdPlayer();
    act(() => o.events?.onReady?.());
    act(() => o.events?.onStateChange?.({ data: YT_STATE.PLAYING }));
    expect(ref.current?.isPlaying()).toBe(true);
  });

  it("reserves the width of Pistes, Lecture and Pause in both Languages", () => {
    view({ currentTrack: track });
    const hidden = (el: HTMLElement) =>
      Array.from(el.querySelectorAll("[aria-hidden='true']")).map(
        (n) => n.textContent,
      );
    expect(hidden(btn("Liste des pistes"))).toContain("Tracks");
    expect(hidden(btn("Lecture"))).toEqual(
      expect.arrayContaining(["Lecture", "Pause", "Play"]),
    );
    expect(hidden(btn("Recommencer"))).toContain("Restart");
  });

  it("offers a first track when the list is empty", () => {
    const onNewTrack = vi.fn<() => void>();
    view({ tracks: [], onNewTrack });
    fireEvent.click(btn("Liste des pistes"));
    fireEvent.click(btn("+ Nouvelle piste"));
    expect(onNewTrack).toHaveBeenCalled();
  });

  it("calls onSelectTrack and closes the panel when a track is clicked", () => {
    const onSelectTrack = vi.fn<(t: MusicTrack) => void>();
    view({ onSelectTrack });
    fireEvent.click(btn("Liste des pistes"));
    fireEvent.click(screen.getByRole("button", { name: /^Tavern Theme/ }));
    expect(onSelectTrack).toHaveBeenCalledWith(track);
    expect(screen.queryByRole("list", { name: "Liste des pistes" })).toBeNull();
    expect(btn("Liste des pistes")).toHaveAttribute("aria-expanded", "false");
  });

  it("reloads the current track when it is picked again after an error", async () => {
    view({ currentTrack: track });
    const { p, o } = await createdPlayer();
    act(() => o.events?.onReady?.());
    act(() => o.events?.onError?.({ data: 150 }));
    fireEvent.click(btn("Liste des pistes"));
    fireEvent.click(screen.getByRole("button", { name: /^Tavern Theme/ }));
    expect(p.loadVideoById).toHaveBeenCalledWith(track.videoId);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows the music bar in English when the Language is English", async () => {
    render(
      <LanguageContext value="en">
        {el({ currentTrack: track })}
      </LanguageContext>,
    );
    const bar = screen.getByRole("region", { name: "Music player" });
    expect(within(bar).getByText("Loop")).toBeVisible();
    expect(btn("Play")).toBeVisible();
    expect(btn("Restart")).toBeVisible();
    const { o } = await createdPlayer();
    act(() => o.events?.onError?.({ data: 150 }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "YouTube playback error",
    );
    fireEvent.click(btn("Track list"));
    expect(
      screen.getByRole("searchbox", { name: "Search a track" }),
    ).toHaveAttribute("placeholder", "Search a track…");
    expect(screen.getByRole("list", { name: "Track list" })).toBeVisible();
  });
});
