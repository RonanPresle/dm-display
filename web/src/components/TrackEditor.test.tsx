import type { MusicTrack, ValidationWarning } from "@dm-display/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastContext } from "../hooks/useToast";
import { LanguageContext } from "../i18n/useCatalog";
import { fakeApi } from "../test/fakeApi";
import type { TrackEditorTarget } from "../utils/trackEditorTarget";
import { TrackEditorSlot } from "./TrackEditor";

const URL_A = "https://youtu.be/AAAAAAAAAAA";
const COMMON = "/api/common/music";
const WORLD = "/api/worlds/eldoria/music";
const track: MusicTrack = {
  id: "/AAAAAAAAAAA",
  title: "Tavern",
  videoId: "AAAAAAAAAAA",
  world: null,
};
const BROKEN: ValidationWarning = {
  path: "worlds/eldoria/music.json",
  code: "invalidYoutubeUrl",
  params: { field: "entries.0.url" },
};

const onStale = vi.fn<() => void>();
let api: ReturnType<typeof fakeApi>;
const toast = vi.fn<(message: string) => void>();
const onClose = vi.fn<() => void>();
const onSaved = vi.fn<(previous: MusicTrack | null) => void>();
const onDeleted = vi.fn<() => void>();

beforeEach(() => {
  api = fakeApi();
  const list = { music: { entries: [{ title: "Tavern", url: URL_A }] } };
  api.serve(COMMON, { ...list, warnings: [] }, 200, { ETag: '"c1"' });
  api.fail(WORLD, "notFound", 404);
  for (const url of [COMMON, WORLD])
    api.serve(`PUT ${url}`, { ...list, warnings: [] }, 200, { ETag: '"2"' });
  for (const spy of [toast, onClose, onStale, onSaved, onDeleted])
    spy.mockClear();
});

const open = (target: TrackEditorTarget, warnings: ValidationWarning[] = []) =>
  render(
    <StrictMode>
      <LanguageContext value="fr">
        <ToastContext value={toast}>
          <TrackEditorSlot
            ref={null}
            target={target}
            worlds={["eldoria"]}
            warnings={warnings}
            isPlaying={() => true}
            active
            onClose={onClose}
            onStale={onStale}
            onSaved={onSaved}
            onDeleted={onDeleted}
            fetchFn={api.fetch}
          />
        </ToastContext>
      </LanguageContext>
    </StrictMode>,
  );

const title = () =>
  screen.getByRole("textbox", { name: "Titre (obligatoire)" });
const link = () =>
  screen.getByRole("textbox", {
    name: "Lien de la vidéo YouTube (obligatoire)",
  });
const button = (name: string) => screen.getByRole("button", { name });
const save = () => userEvent.click(button("Enregistrer"));

describe("TrackEditor", () => {
  it("asks for a title and a link before any request", async () => {
    open({ kind: "new", world: null });
    await save();
    expect(screen.getByText("Indiquez un titre.")).toBeVisible();
    expect(
      screen.getByText("Collez le lien de la vidéo YouTube."),
    ).toBeVisible();
    expect(api.calls).toEqual([]);
  });

  it("refuses a link that is no YouTube video, before any request", async () => {
    open({ kind: "new", world: null });
    await userEvent.type(title(), "Storm");
    await userEvent.type(link(), "https://vimeo.com/12345");
    expect(
      screen.getByText("Ce lien n’est pas une vidéo YouTube reconnue."),
    ).toBeVisible();
    await save();
    expect(api.calls).toEqual([]);
  });

  it("names the recognised video and adds the track to the chosen scope", async () => {
    open({ kind: "new", world: null });
    await userEvent.type(title(), "Storm");
    await userEvent.type(link(), "https://youtu.be/BBBBBBBBBBB");
    expect(screen.getByText("✓ Vidéo reconnue (BBBBBBBBBBB)")).toBeVisible();
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Monde" }),
      "eldoria",
    );
    expect(
      screen.getByText("Fichier : worlds/eldoria/music.json"),
    ).toBeVisible();
    await save();
    expect(api.writes).toMatchObject([{ url: WORLD, ifNoneMatch: "*" }]);
    expect(toast).toHaveBeenCalledWith("Piste « Storm » enregistrée.");
    expect(onSaved).toHaveBeenCalled();
  });

  it("opens a track on its saved fields and saves the edit", async () => {
    open({ kind: "edit", track });
    await screen.findByDisplayValue("Tavern");
    expect(link()).toHaveValue(URL_A);
    await userEvent.type(title(), " night");
    await save();
    expect(api.writes).toMatchObject([
      { url: COMMON, ifMatch: '"c1"', body: { entries: [{ url: URL_A }] } },
    ]);
    expect(onSaved).toHaveBeenCalledWith(track, {
      title: "Tavern night",
      url: URL_A,
      world: null,
    });
  });

  /** Opens the track, edits it, then saves over a file changed elsewhere. */
  async function saveOverAChange() {
    open({ kind: "edit", track });
    await screen.findByDisplayValue("Tavern");
    await userEvent.type(title(), " night");
    const theirs = { music: { entries: [{ title: "Inn", url: URL_A }] } };
    api.serve(COMMON, { ...theirs, warnings: [] }, 200, { ETag: '"c2"' });
    api.serve(
      `PUT ${COMMON}`,
      { error: { code: "preconditionFailed", params: {} } },
      412,
      { ETag: '"c2"' },
    );
    await save();
    await screen.findByRole("alertdialog");
  }

  it("reloads the track from a file that changed", async () => {
    await saveOverAChange();
    await userEvent.click(button("Recharger"));
    expect(await screen.findByDisplayValue("Inn")).toBeVisible();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("overwrites a file that changed with the ETag it has now", async () => {
    await saveOverAChange();
    const saved = { music: { entries: [] }, warnings: [] };
    api.serve(`PUT ${COMMON}`, saved, 200, { ETag: '"c3"' });
    await userEvent.click(button("Écraser"));
    expect(api.writes.at(-1)).toMatchObject({ url: COMMON, ifMatch: '"c2"' });
    expect(onSaved).toHaveBeenCalled();
  });

  it("reports the track as overwritten, edits made under the prompt included", async () => {
    await saveOverAChange();
    await userEvent.type(title(), " long");
    const saved = { music: { entries: [] }, warnings: [] };
    api.serve(`PUT ${COMMON}`, saved, 200, { ETag: '"c3"' });
    await userEvent.click(button("Écraser"));
    expect(toast).toHaveBeenCalledWith(
      "Piste « Tavern night long » enregistrée.",
    );
    expect(onSaved).toHaveBeenCalledWith(track, {
      title: "Tavern night long",
      url: URL_A,
      world: null,
    });
  });

  it("does not overwrite with a link that is no YouTube video", async () => {
    await saveOverAChange();
    await userEvent.clear(link());
    await userEvent.click(button("Écraser"));
    expect(api.writes).toHaveLength(1);
    expect(
      screen.getByText("Collez le lien de la vidéo YouTube."),
    ).toBeVisible();
  });

  it("says the lists are stale when the track is gone from the file", async () => {
    const none = { music: { entries: [] }, warnings: [] };
    api.serve(COMMON, none, 200, { ETag: '"c2"' });
    open({ kind: "edit", track });
    await vi.waitFor(() => expect(onStale).toHaveBeenCalled());
  });

  it("deletes after a confirmation that says the track will stop", async () => {
    open({ kind: "edit", track });
    await screen.findByDisplayValue("Tavern");
    await userEvent.click(button("Supprimer"));
    expect(
      await screen.findByText(
        "Supprimer cette piste ? Elle est en cours de lecture et sera arrêtée.",
      ),
    ).toBeVisible();
    await userEvent.click(button("Supprimer définitivement"));
    expect(api.writes).toMatchObject([{ body: { entries: [] } }]);
    expect(toast).toHaveBeenCalledWith("Piste « Tavern » supprimée.");
  });

  it("shows a read-only scope's warnings and saves nothing to it", async () => {
    open({ kind: "new", world: "eldoria" }, [BROKEN]);
    expect(screen.getByRole("status")).toHaveTextContent(
      "eldoria : liste en lecture seule",
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "worlds/eldoria/music.json",
    );
    expect(button("Enregistrer")).toBeDisabled();
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Monde" }),
      "",
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(button("Enregistrer")).toBeEnabled();
  });
});
