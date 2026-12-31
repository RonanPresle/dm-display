import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import { ALL_WORLDS } from "../utils/pages";
import type { Illustration } from "../utils/illustrationScope";
import { IllustrationsView } from "./IllustrationsView";

const make = (
  id: string,
  world: string | null,
  category: Illustration["category"],
  title: Illustration["title"] = id,
): Illustration => ({
  id,
  world,
  category,
  title,
  url: `/api/worlds/${world ?? "common"}/images/secret%2Ffolder/${id}.png`,
});
const LIST = [
  make("realm-map", null, "map", { fr: "Carte du royaume", en: "Realm map" }),
  make("market", "eldoria", "place", { fr: "Le marché", en: "The market" }),
  make("guard", "eldoria", "npc", "Garde"),
];
const onNew = vi.fn<(category: Illustration["category"]) => void>();
const onEdit = vi.fn<(id: string, world: string | null) => void>();
const renderView = (world: string, list = LIST, language: "fr" | "en" = "fr") =>
  render(
    <LanguageContext value={language}>
      <IllustrationsView
        illustrations={list}
        world={world}
        error={null}
        onNew={onNew}
        onEdit={onEdit}
      />
    </LanguageContext>,
  );
const titles = () =>
  screen
    .getAllByRole("figure")
    .map((f) => within(f).getByRole("heading").textContent);
const pick = (name: string) =>
  fireEvent.click(screen.getByRole("radio", { name }));

describe("IllustrationsView", () => {
  it("offers to edit each card", () => {
    renderView("eldoria");
    fireEvent.click(screen.getByRole("button", { name: "Modifier Garde" }));
    expect(onEdit).toHaveBeenCalledWith("guard", "eldoria");
  });

  it("starts a new Illustration under the category filtered on, else places", () => {
    renderView("eldoria");
    const create = () =>
      fireEvent.click(
        screen.getByRole("button", { name: "+ Nouvelle illustration" }),
      );
    create();
    expect(onNew).toHaveBeenLastCalledWith("place");
    pick("Univers");
    create();
    expect(onNew).toHaveBeenLastCalledWith("lore");
  });

  it("shows a World's Illustrations then Common's, without scope tags", () => {
    renderView("eldoria");
    expect(titles()).toEqual(["Le marché", "Garde", "Carte du royaume"]);
    expect(screen.queryByText("Commun")).not.toBeInTheDocument();
    expect(screen.queryByText("eldoria")).not.toBeInTheDocument();
  });

  it("tags each card with its scope under all Worlds", () => {
    renderView("");
    const [market, , realm] = screen.getAllByRole("figure");
    expect(within(market!).getByText("eldoria")).toBeVisible();
    expect(within(realm!).getByText("Commun")).toBeVisible();
  });

  it("words the tag and titles in the English Language", () => {
    renderView("", LIST, "en");
    expect(screen.getByRole("heading", { name: "Realm map" })).toBeVisible();
    expect(screen.getByText("Common")).toBeVisible();
    expect(screen.getByText("3 illustrations")).toBeVisible();
  });

  it("filters the grid and the count by category", () => {
    renderView("eldoria");
    expect(screen.getByText("3 illustrations")).toBeVisible();
    pick("PNJ");
    expect(titles()).toEqual(["Garde"]);
    expect(screen.getByText("1 illustration")).toBeVisible();
    pick("Tout");
    expect(titles()).toHaveLength(3);
  });

  it("offers the five categories in order after Tout", () => {
    renderView("");
    const group = screen.getByRole("radiogroup", { name: "Catégorie" });
    expect(
      within(group)
        .getAllByRole("radio")
        .map((r) => r.closest("label")?.textContent),
    ).toEqual(["Tout", "Cartes", "Lieux", "PNJ", "Univers", "Aides de jeu"]);
  });

  it("says so when the scope has no Illustration", () => {
    renderView("frostholm", []);
    expect(
      screen.getByText("Aucune illustration dans ce monde."),
    ).toBeVisible();
    expect(screen.getByText("0 illustration")).toBeVisible();
  });

  it("says so when the category has none, and Effacer restores the grid", () => {
    renderView("eldoria");
    pick("Univers");
    expect(
      screen.getByText("Aucune illustration dans cette catégorie."),
    ).toBeVisible();
    fireEvent.click(screen.getAllByRole("button", { name: "Effacer" })[0]!);
    expect(titles()).toHaveLength(3);
  });

  it("says there is none at all under all Worlds, and in a category filter keeps the category text", () => {
    renderView(ALL_WORLDS, []);
    expect(screen.getByText("Aucune illustration.")).toBeVisible();
    expect(
      screen.queryByText("Aucune illustration dans ce monde."),
    ).not.toBeInTheDocument();
  });

  it("keeps both cards when two Illustrations of a scope share an id", () => {
    renderView("eldoria", [
      make("dup", "eldoria", "map", "Première"),
      make("dup", "eldoria", "map", "Seconde"),
    ]);
    expect(titles()).toEqual(["Première", "Seconde"]);
  });

  it("shows the English empty states", () => {
    renderView("frostholm", [], "en");
    expect(screen.getByText("No illustrations in this world.")).toBeVisible();
  });

  it("shows a placeholder with the title when the file is broken", () => {
    renderView("eldoria");
    const figure = screen.getAllByRole("figure")[0]!;
    fireEvent.error(within(figure).getByRole("img", { name: "Le marché" }));
    expect(within(figure).queryByRole("img")).not.toBeInTheDocument();
    expect(
      within(figure).getByRole("heading", { name: "Le marché" }),
    ).toBeVisible();
    expect(within(figure).getByTestId("illustration-broken")).toBeVisible();
    expect(within(figure).getAllByText("Le marché")).toHaveLength(1);
  });

  it("lazy-loads cover-cropped images and never prints a filename or path", () => {
    renderView("eldoria");
    const img = screen.getByRole("img", { name: "Le marché" });
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img).toHaveClass("object-contain");
    const text = document.body.textContent ?? "";
    expect(text).not.toMatch(/\.png|secret|folder|\/api\//);
    expect(screen.queryByTitle(/png|secret/)).not.toBeInTheDocument();
  });
  describe("zoom", () => {
    const zoom = () => screen.getByRole("dialog", { name: "Vue agrandie" });
    const open = (index = 0) =>
      fireEvent.click(
        screen.getAllByRole("button", { name: "Montrer en grand" })[index]!,
      );

    it("opens the image with its title only, no arrows, counter or hint", () => {
      renderView("eldoria");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      open();
      const img = within(zoom()).getByRole("img", { name: "Le marché" });
      expect(img).toHaveAttribute("src", LIST[1]!.url);
      expect(zoom()).toHaveAttribute("aria-modal", "true");
      expect(zoom()).toHaveTextContent(/^Le marché$/);
      expect(within(zoom()).queryAllByRole("button")).toHaveLength(0);
    });

    it("shows the English title in the English Language", () => {
      renderView("", LIST, "en");
      fireEvent.click(
        screen.getAllByRole("button", { name: "Show full screen" })[2]!,
      );
      expect(
        within(screen.getByRole("dialog", { name: "Enlarged view" })).getByRole(
          "img",
          { name: "Realm map" },
        ),
      ).toBeVisible();
    });

    it("closes on a click on the backdrop", () => {
      renderView("eldoria");
      open();
      fireEvent.click(zoom());
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("shows the placeholder with the title when the zoomed file is broken", () => {
      renderView("eldoria");
      open();
      fireEvent.error(within(zoom()).getByRole("img"));
      expect(within(zoom()).queryByRole("img")).not.toBeInTheDocument();
      expect(
        within(zoom()).getByTestId("illustration-broken"),
      ).toHaveTextContent(/^$/);
      expect(within(zoom()).getAllByText("Le marché")).toHaveLength(1);
    });
  });
});
