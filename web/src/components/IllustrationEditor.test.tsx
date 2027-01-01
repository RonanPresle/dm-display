import { act, fireEvent, render, screen } from "@testing-library/react";
import type { UsageData } from "@dm-display/shared";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastContext } from "../hooks/useToast";
import { LanguageContext } from "../i18n/useCatalog";
import { fakeApi } from "../test/fakeApi";
import {
  IllustrationEditor,
  NewIllustrationEditor,
} from "./IllustrationEditor";

const URL_ENTRY = "/api/illustrations/old-map?currentWorld=eldoria";
const UPLOAD = "/api/worlds/eldoria/images/illustrations?name=ruins.png";
const ENTRY = {
  id: "old-map",
  file: "illustrations/old map.png",
  title: "Carte",
  category: "map",
  world: "eldoria",
};
const png = new File(["bytes"], "ruins.png", { type: "image/png" });

const onStale = vi.fn<() => void>();
let api: ReturnType<typeof fakeApi>;
const toast = vi.fn<(message: string) => void>();
const onSaved = vi.fn<() => void>();
const onClose = vi.fn<() => void>();
const revoked: string[] = [];

beforeEach(() => {
  api = fakeApi();
  api.serve(URL_ENTRY, { illustration: ENTRY, warnings: [] }, 200, {
    ETag: '"v1"',
  });
  // jsdom has no object URLs.
  URL.createObjectURL = (file) => `blob:${file instanceof File && file.name}`;
  URL.revokeObjectURL = (url) => void revoked.push(url);
  revoked.length = 0;
  toast.mockClear();
  onSaved.mockClear();
  onClose.mockClear();
});

afterEach(() => vi.restoreAllMocks());

const scenario = (markdown: string) => ({
  scenario: { markdown },
  warnings: [],
});

const USAGE = {
  lists: [],
  worlds: ["eldoria", "frostholm"],
  data: {
    npcs: [],
    combatants: [],
    talents: [],
    states: [],
    qualities: [],
    skills: [],
  },
};

const FRAME = {
  ref: null,
  active: true,
  worlds: ["eldoria", "frostholm"],
  onClose,
  onStale,
  onSaved,
};

const wrap = (node: React.ReactNode) =>
  render(
    <StrictMode>
      <LanguageContext value="fr">
        <ToastContext value={toast}>{node}</ToastContext>
      </LanguageContext>
    </StrictMode>,
  );

const openNew = () =>
  wrap(
    <NewIllustrationEditor
      {...FRAME}
      world="eldoria"
      category="place"
      fetchFn={api.fetch}
    />,
  );

const openEdit = async (talents: UsageData["talents"] = []) => {
  wrap(
    <IllustrationEditor
      {...FRAME}
      id="old-map"
      world="eldoria"
      usage={{ ...USAGE, data: { ...USAGE.data, talents } }}
      fetchFn={api.fetch}
    />,
  );
  await screen.findByRole("textbox", {
    name: "Titre en français (obligatoire)",
  });
};

const fileInput = () => screen.getByLabelText("Image", { selector: "input" });
const title = () =>
  screen.getByRole("textbox", { name: "Titre en français (obligatoire)" });
const save = () => screen.getByRole("button", { name: "Enregistrer" });

describe("the Illustration editor", () => {
  it("says which files it takes, and how big", () => {
    openNew();
    expect(
      screen.getByText(/PNG, JPEG, WebP, GIF ou AVIF, 20 Mo au plus/),
    ).toBeInTheDocument();
    expect(fileInput()).toHaveAttribute(
      "accept",
      expect.stringContaining("image/avif"),
    );
    expect(screen.getByText("Glissez une image ici")).toBeInTheDocument();
    expect(save()).toBeDisabled();
  });

  it("previews a chosen image without uploading it", async () => {
    openNew();
    await userEvent.upload(fileInput(), png);
    expect(screen.getByRole("img")).toHaveAttribute("src", "blob:ruins.png");
    expect(api.writes).toEqual([]);
  });

  it("previews a dropped image", () => {
    openNew();
    fireEvent.drop(screen.getByText("Glissez une image ici"), {
      dataTransfer: { files: [png] },
    });
    expect(screen.getByRole("img")).toHaveAttribute("src", "blob:ruins.png");
  });

  it("shows the saved image of an entry", async () => {
    await openEdit();
    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      "/api/worlds/eldoria/images/illustrations/old%20map.png",
    );
  });

  it("releases the previous preview when another image is picked", async () => {
    openNew();
    await userEvent.upload(fileInput(), png);
    await userEvent.upload(
      fileInput(),
      new File(["x"], "other.png", { type: "image/png" }),
    );
    expect(revoked).toContain("blob:ruins.png");
    expect(screen.getByRole("img")).toHaveAttribute("src", "blob:other.png");
  });

  it("asks for a French title before uploading anything", async () => {
    openNew();
    await userEvent.upload(fileInput(), png);
    await userEvent.click(save());
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Indiquez au moins le titre en français.",
    );
    expect(api.writes).toEqual([]);
  });

  it("uploads, creates the entry, and says so", async () => {
    api.serve(`POST ${UPLOAD}`, { path: "illustrations/ruins.png" }, 201);
    api.serve(
      "POST /api/illustrations",
      { illustration: { ...ENTRY, title: "Ruines" }, warnings: [] },
      201,
    );
    openNew();
    await userEvent.upload(fileInput(), png);
    await userEvent.type(title(), "Ruines");
    await userEvent.click(save());
    expect(toast).toHaveBeenCalledWith("Illustration « Ruines » enregistrée.");
    expect(onSaved).toHaveBeenCalled();
    expect(api.writes[1]?.body).toMatchObject({
      file: "illustrations/ruins.png",
      category: "place",
      world: "eldoria",
    });
  });

  it.each([
    [413, "payloadTooLarge", "Fichier trop volumineux (20 Mo maximum)"],
    [
      415,
      "imageTypeMismatch",
      "Le contenu du fichier ne correspond pas à son type d’image",
    ],
  ])("shows a %i from the upload, translated", async (status, code, text) => {
    api.serve(
      `POST ${UPLOAD}`,
      {
        error: { code, params: {} },
        issues: [{ path: "", code, params: {} }],
      },
      status,
    );
    openNew();
    await userEvent.upload(fileInput(), png);
    await userEvent.type(title(), "Ruines");
    await userEvent.click(save());
    expect(await screen.findByRole("alert")).toHaveTextContent(text);
    expect(api.writes).toHaveLength(1);
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("writes nothing when a picked image is discarded", async () => {
    await openEdit();
    await userEvent.upload(fileInput(), png);
    await userEvent.click(screen.getByRole("button", { name: "Annuler" }));
    await userEvent.click(screen.getByRole("button", { name: "Abandonner" }));
    await act(async () => {});
    expect(onClose).toHaveBeenCalled();
    expect(api.writes).toEqual([]);
  });

  describe("changing its scope", () => {
    const OLD = "/api/worlds/eldoria/images/illustrations/old%20map.png";
    const COPY = "/api/common/images/illustrations?name=old%20map.png";
    const world = () => screen.getByRole("combobox", { name: "Monde" });
    const toCommon = () =>
      userEvent.selectOptions(world(), "Commun (tous les mondes)");

    it("says where it will move, only once the scope changes", async () => {
      await openEdit();
      expect(screen.queryByText(/L’illustration ira/)).not.toBeInTheDocument();
      await toCommon();
      expect(
        screen.getByText("L’illustration ira dans Commun (tous les mondes)."),
      ).toBeInTheDocument();
      await userEvent.selectOptions(world(), "frostholm");
      expect(
        screen.getByText("L’illustration ira dans frostholm."),
      ).toBeInTheDocument();
    });

    it("copies the old file to the new scope, once, then moves the entry", async () => {
      api.serve(OLD, "bytes");
      api.serve(`POST ${COPY}`, { path: "illustrations/old-map.png" }, 201);
      api.fail(`PUT ${URL_ENTRY}`, "invalidBody", 400);
      await openEdit();
      await toCommon();
      await userEvent.click(save());
      await screen.findByRole("alert");
      api.serve(`PUT ${URL_ENTRY}`, {
        illustration: { ...ENTRY, world: null },
        warnings: [],
      });
      await userEvent.click(save());
      expect(onSaved).toHaveBeenCalled();
      expect(api.writes.map((w) => `${w.method} ${w.url}`)).toEqual([
        `POST ${COPY}`,
        `PUT ${URL_ENTRY}`,
        `PUT ${URL_ENTRY}`,
      ]);
      expect(api.writes[2]?.body).toMatchObject({
        file: "illustrations/old-map.png",
        world: null,
      });
    });

    it("leaves the entry alone when the old file cannot be read", async () => {
      api.fail(OLD, "notFound", 404);
      await openEdit();
      await toCommon();
      await userEvent.click(save());
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "choisissez une autre image",
      );
      expect(api.writes).toEqual([]);
      expect(onSaved).not.toHaveBeenCalled();
    });
  });

  describe("deleting", () => {
    const del = () => screen.getByRole("button", { name: "Supprimer" });
    const cite = (world: string, markdown: string) =>
      api.serve(`/api/worlds/${world}/scenario`, scenario(markdown));

    it("counts the citations of every World's Scenario", async () => {
      cite(
        "eldoria",
        "[[illustrations:old-map]] [[illustrations:old-map|ici]]",
      );
      cite("frostholm", "[[illustrations:old-map]] [[illustrations:other]]");
      await openEdit([
        {
          id: "cartographer",
          name: "Cartographer",
          description: "[[illustrations:old-map]]",
        },
      ]);
      await userEvent.click(del());
      expect(await screen.findByRole("alertdialog")).toHaveAccessibleName(
        "Supprimer cette illustration ? Les scénarios y renvoient 3 fois.",
      );
    });

    it("asks without a count when nothing cites it", async () => {
      api.fail("/api/worlds/eldoria/scenario", "notFound", 404);
      cite("frostholm", "Rien");
      await openEdit();
      await userEvent.click(del());
      expect(await screen.findByRole("alertdialog")).toHaveAccessibleName(
        "Supprimer cette illustration ?",
      );
    });

    it("deletes the version opened, then says so", async () => {
      cite("eldoria", "Rien");
      cite("frostholm", "Rien");
      api.serve(`DELETE ${URL_ENTRY}`, null, 204);
      await openEdit();
      await userEvent.click(del());
      await userEvent.click(
        await screen.findByRole("button", { name: "Supprimer définitivement" }),
      );
      expect(api.writes).toMatchObject([
        { method: "DELETE", url: URL_ENTRY, ifMatch: '"v1"' },
      ]);
      expect(toast).toHaveBeenCalledWith("Illustration « Carte » supprimée.");
      expect(onSaved).toHaveBeenCalled();
    });

    it("is not offered for a new Illustration", () => {
      openNew();
      expect(
        screen.queryByRole("button", { name: "Supprimer" }),
      ).not.toBeInTheDocument();
    });
  });
});
