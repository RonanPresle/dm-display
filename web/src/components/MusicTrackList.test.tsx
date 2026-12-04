import type { MusicTrack } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MusicTrackList, type MusicTrackListProps } from "./MusicTrackList";

const mk = (
  id: string,
  title: string,
  world: string | null = null,
): MusicTrack => ({
  id,
  title,
  videoId: "dQw4w9WgXcQ",
  world,
});
const tracks = [
  mk("f:b", "Battle", "faerun"),
  mk("g:z", "Zephyr"),
  mk("e:c", "City", "eberron"),
  mk("g:a", "Ambience"),
  mk("f:a", "Alley", "faerun"),
];
const view = (overrides: Partial<MusicTrackListProps> = {}) =>
  render(
    <MusicTrackList
      tracks={tracks}
      activeWorld="faerun"
      currentTrackId={null}
      query=""
      onQueryChange={vi.fn()}
      onSelect={vi.fn()}
      {...overrides}
    />,
  );

describe("MusicTrackList", () => {
  it("lists global tracks before active-world tracks alphabetically with scope badges", () => {
    view();
    const list = screen.getByRole("list", { name: "Music tracks" });
    expect(list).toHaveClass("max-h-60", "overflow-y-auto");
    const labels = within(list)
      .getAllByRole("button")
      .map((b) => b.textContent);
    expect(labels).toEqual([
      "AmbienceGlobal",
      "ZephyrGlobal",
      "Alleyfaerun",
      "Battlefaerun",
    ]);
  });

  it("marks only the active track with aria-current", () => {
    view({ currentTrackId: "f:a" });
    expect(screen.getByRole("button", { name: /Alley/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(
      screen.getByRole("button", { name: /Ambience/ }),
    ).not.toHaveAttribute("aria-current");
  });

  it("calls onSelect with the clicked track", () => {
    const onSelect = vi.fn();
    view({ onSelect });
    fireEvent.click(screen.getByRole("button", { name: /Battle/ }));
    expect(onSelect).toHaveBeenCalledWith(tracks[0]);
  });

  it("renders search box, filters by query, and calls onQueryChange", () => {
    const onQueryChange = vi.fn();
    view({ query: "bat", onQueryChange });
    const input = screen.getByRole("searchbox", { name: "Search tracks" });
    expect(input).toHaveAttribute("placeholder", "Search tracks…");
    expect(input).toHaveValue("bat");
    expect(
      within(screen.getByRole("list", { name: "Music tracks" })).getAllByRole(
        "button",
      ),
    ).toHaveLength(1);
    fireEvent.change(input, { target: { value: "zep" } });
    expect(onQueryChange).toHaveBeenCalledWith("zep");
  });

  it("shows Clear button only when query is non-empty and clears it on click", () => {
    const onQueryChange = vi.fn();
    const { rerender } = view({ query: "", onQueryChange });
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
    rerender(
      <MusicTrackList
        tracks={tracks}
        activeWorld="faerun"
        currentTrackId={null}
        query="bat"
        onQueryChange={onQueryChange}
        onSelect={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onQueryChange).toHaveBeenCalledWith("");
  });

  it("shows query empty state when search matches no tracks", () => {
    view({ query: " dragon " });
    expect(screen.getByText('No tracks match "dragon".')).toBeVisible();
    expect(screen.queryByRole("list", { name: "Music tracks" })).toBeNull();
  });

  it("shows world empty state when active world has no tracks", () => {
    view({ tracks: [mk("e:c", "City", "eberron")], activeWorld: "faerun" });
    expect(screen.getByText("No tracks for this world.")).toBeVisible();
    expect(screen.queryByRole("list", { name: "Music tracks" })).toBeNull();
  });
});
