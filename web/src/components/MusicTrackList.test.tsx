import type { MusicTrack } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MusicTrackList, type MusicTrackListProps } from "./MusicTrackList";

const mk = (id: string, title: string, world: string | null = null) =>
  ({ id, title, videoId: "dQw4w9WgXcQ", world }) satisfies MusicTrack;
const tracks = [
  mk("f:b", "Battle", "faerun"),
  mk("g:z", "Zephyr"),
  mk("e:c", "City", "eberron"),
  mk("g:a", "Ambience"),
  mk("f:a", "Alley", "faerun"),
];
const el = (overrides: Partial<MusicTrackListProps> = {}) => (
  <MusicTrackList
    tracks={tracks}
    activeWorld="faerun"
    currentTrackId={null}
    query=""
    onQueryChange={vi.fn<(q: string) => void>()}
    onSelect={vi.fn<(t: MusicTrack) => void>()}
    worlds={["eberron", "faerun"]}
    warnings={[]}
    onNew={vi.fn<() => void>()}
    onEdit={vi.fn<(t: MusicTrack) => void>()}
    {...overrides}
  />
);
const view = (overrides: Partial<MusicTrackListProps> = {}) =>
  render(el(overrides));

describe("MusicTrackList", () => {
  it("lists global tracks before active-world tracks alphabetically with scope badges", () => {
    view();
    const list = screen.getByRole("list", { name: "Liste des pistes" });
    expect(list).toHaveClass("max-h-[160px]", "overflow-y-auto");
    expect(list.className).toContain("minmax(260px,1fr)");
    const labels = within(list)
      .getAllByRole("listitem")
      .map((item) => item.textContent);
    expect(labels).toEqual([
      "AmbienceGlobal",
      "ZephyrGlobal",
      "Alleyfaerun",
      "Battlefaerun",
    ]);
  });

  it("marks only the active track with aria-current", () => {
    view({ currentTrackId: "f:a" });
    expect(screen.getByRole("button", { name: /^Alley/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(
      screen.getByRole("button", { name: /^Ambience/ }),
    ).not.toHaveAttribute("aria-current");
  });

  it("calls onSelect with the clicked track", () => {
    const onSelect = vi.fn<(t: MusicTrack) => void>();
    view({ onSelect });
    fireEvent.click(screen.getByRole("button", { name: /^Battle/ }));
    expect(onSelect).toHaveBeenCalledWith(tracks[0]);
  });

  it("renders search box, filters by query, and calls onQueryChange", () => {
    const onQueryChange = vi.fn<(q: string) => void>();
    view({ query: "bat", onQueryChange });
    const input = screen.getByRole("searchbox", {
      name: "Rechercher une piste",
    });
    expect(input).toHaveAttribute("placeholder", "Rechercher une piste…");
    expect(input).toHaveValue("bat");
    expect(
      within(
        screen.getByRole("list", { name: "Liste des pistes" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(1);
    fireEvent.change(input, { target: { value: "zep" } });
    expect(onQueryChange).toHaveBeenCalledWith("zep");
  });

  it("has no Clear button and clears a non-empty search on Escape", () => {
    const onQueryChange = vi.fn<(q: string) => void>();
    view({ query: "bat", onQueryChange });
    expect(screen.queryByRole("button", { name: "Effacer" })).toBeNull();
    const input = screen.getByRole("searchbox", {
      name: "Rechercher une piste",
    });
    expect(input.parentElement?.parentElement).toHaveClass("max-w-[420px]");
    fireEvent.keyDown(input, { key: "Escape" });
    expect(onQueryChange).toHaveBeenCalledWith("");
  });

  it("lets Escape reach the shell when the search is empty", () => {
    const onQueryChange = vi.fn<(q: string) => void>();
    const onWindowKey = vi.fn<(e: KeyboardEvent) => void>();
    window.addEventListener("keydown", onWindowKey);
    view({ query: "", onQueryChange });
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });
    window.removeEventListener("keydown", onWindowKey);
    expect(onQueryChange).not.toHaveBeenCalled();
    expect(onWindowKey).toHaveBeenCalledTimes(1);
  });

  it("keeps Escape from the shell while it clears a search", () => {
    const onWindowKey = vi.fn<(e: KeyboardEvent) => void>();
    window.addEventListener("keydown", onWindowKey);
    view({ query: "bat" });
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });
    window.removeEventListener("keydown", onWindowKey);
    expect(onWindowKey).not.toHaveBeenCalled();
  });

  it("shows query empty state when search matches no tracks", () => {
    view({ query: " dragon " });
    expect(
      screen.getByText("Aucune piste ne correspond à « dragon »."),
    ).toBeVisible();
    expect(screen.queryByRole("list", { name: "Liste des pistes" })).toBeNull();
  });

  it("shows world empty state when active world has no tracks", () => {
    view({ tracks: [mk("e:c", "City", "eberron")], activeWorld: "faerun" });
    expect(screen.getByText("Aucune piste pour ce monde.")).toBeVisible();
    expect(screen.queryByRole("list", { name: "Liste des pistes" })).toBeNull();
  });

  it("offers a new track and the edit of each one", () => {
    const onNew = vi.fn<() => void>();
    const onEdit = vi.fn<(t: MusicTrack) => void>();
    view({ onNew, onEdit, tracks: [] });
    fireEvent.click(screen.getByRole("button", { name: "+ Nouvelle piste" }));
    expect(onNew).toHaveBeenCalled();
    view({ onEdit });
    fireEvent.click(screen.getByRole("button", { name: "Modifier Zephyr" }));
    expect(onEdit).toHaveBeenCalledWith(tracks[1]);
  });

  it("locks the tracks of a list with warnings, and says why", () => {
    const warnings = [
      {
        path: "common/music.json",
        code: "invalidYoutubeUrl",
        params: { field: "entries.0.url" },
      },
    ];
    view({ warnings });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Global : liste en lecture seule",
    );
    expect(
      screen.getByRole("button", { name: "Modifier Zephyr" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Modifier Alley" }),
    ).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "+ Nouvelle piste" }),
    ).toBeEnabled();
  });
});
