import type { TalentRecord } from "@dm-display/shared";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import { ruleLookupOf } from "../test/ruleLookup";
import { TalentCard } from "./TalentCard";

const BASE: TalentRecord = {
  id: "grit",
  tier: 1,
  activation: "passive",
  ranked: true,
  isCustom: false,
  name: { fr: "Cran", en: "Grit" },
  description: {
    fr: "Augmente le seuil de stress de 1.",
    en: "Increase strain threshold by 1.",
  },
};
const inEnglish = (talent: TalentRecord) => (
  <LanguageContext value="en">
    <TalentCard
      talent={talent}
      highlighted={false}
      onEdit={() => {}}
      onDuplicate={() => {}}
    />
  </LanguageContext>
);
const title = () => screen.getByRole("heading", { level: 3 });

describe("TalentCard", () => {
  it("renders active language name, description, and core badges", () => {
    render(
      <TalentCard
        talent={BASE}
        highlighted={false}
        onEdit={() => {}}
        onDuplicate={() => {}}
      />,
    );
    const card = screen.getByRole("article");
    expect(within(card).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Cran",
    );
    expect(card).toHaveTextContent("Augmente le seuil de stress de 1.");
    expect(within(card).getByText("Rang 1")).toBeVisible();
    expect(within(card).getByText("Passif")).toBeVisible();
    expect(within(card).getByText("Cumulable")).toBeVisible();
  });

  it("renders Non cumulable when talent is not ranked", () => {
    render(
      <TalentCard
        talent={{ ...BASE, activation: "active-action", ranked: false }}
        highlighted={false}
        onEdit={() => {}}
        onDuplicate={() => {}}
      />,
    );
    expect(screen.getByText("Actif (action)")).toBeVisible();
    expect(screen.getByText("Non cumulable")).toBeVisible();
  });

  it("renders optional source badge only when defined", () => {
    const { rerender } = render(
      <TalentCard
        talent={{ ...BASE, source: "Genesys Core" }}
        highlighted={false}
        onEdit={() => {}}
        onDuplicate={() => {}}
      />,
    );
    expect(screen.getByText("Genesys Core")).toBeVisible();
    rerender(
      <TalentCard
        talent={BASE}
        highlighted={false}
        onEdit={() => {}}
        onDuplicate={() => {}}
      />,
    );
    expect(screen.queryByText("Genesys Core")).not.toBeInTheDocument();
  });

  it("renders Maison badge only when talent is custom", () => {
    const { rerender } = render(
      <TalentCard
        talent={{ ...BASE, isCustom: true }}
        highlighted={false}
        onEdit={() => {}}
        onDuplicate={() => {}}
      />,
    );
    expect(screen.getByText("Maison")).toBeVisible();
    rerender(
      <TalentCard
        talent={BASE}
        highlighted={false}
        onEdit={() => {}}
        onDuplicate={() => {}}
      />,
    );
    expect(screen.queryByText("Maison")).not.toBeInTheDocument();
  });

  it("shows the screen Language with no per-card switch", () => {
    const { rerender } = render(
      <TalentCard
        talent={BASE}
        highlighted={false}
        onEdit={() => {}}
        onDuplicate={() => {}}
      />,
    );
    expect(title()).toHaveTextContent("Cran");
    rerender(inEnglish(BASE));
    expect(title()).toHaveTextContent("Grit");
    expect(screen.getByText("Increase strain threshold by 1.")).toBeVisible();
    // Duplicate is the only button: none switches the Language.
    expect(screen.getAllByRole("button")).toEqual([
      screen.getByRole("button", {
        name: "Duplicate Grit as a homebrew talent",
      }),
    ]);
    expect(screen.queryByText(/only$/)).not.toBeInTheDocument();
  });

  it("falls back to the other language with a badge and its lang", () => {
    const enOnly = { ...BASE, name: { en: "Grit" }, description: { en: "E" } };
    const { rerender } = render(
      <TalentCard
        talent={enOnly}
        highlighted={false}
        onEdit={() => {}}
        onDuplicate={() => {}}
      />,
    );
    expect(title()).toHaveTextContent("Grit");
    expect(title()).toHaveAttribute("lang", "en");
    expect(screen.getByText("E").closest("[lang]")).toHaveAttribute(
      "lang",
      "en",
    );
    expect(screen.getByText("EN seul")).toBeVisible();

    rerender(inEnglish({ ...BASE, description: "Seuil +1." }));
    expect(title()).toHaveTextContent("Grit");
    expect(screen.getByText("Seuil +1.").closest("[lang]")).toHaveAttribute(
      "lang",
      "fr",
    );
    expect(screen.getByText("FR only")).toBeVisible();
  });

  it("renders GFM Markdown in descriptions and escapes raw HTML", () => {
    const description =
      "Use **bold**.\n\n- First\n\n| A |\n| - |\n| B |\n\n<script>x</script><img src=x onerror=x>";
    const { container: c } = render(
      <TalentCard
        talent={{ ...BASE, description }}
        highlighted={false}
        onEdit={() => {}}
        onDuplicate={() => {}}
      />,
    );
    expect(c.querySelector("strong")).toHaveTextContent("bold");
    expect(c.querySelector("li")).toHaveTextContent("First");
    expect(c.querySelector("td")).toHaveTextContent("B");
    expect(c.querySelector("script")).toBeNull();
    expect(c.querySelector("img")).toBeNull();
  });

  it("degrades unresolved rule tokens to plain text without brackets", () => {
    const description = "Applique [[states:missing|Missing]].";
    render(
      <TalentCard
        talent={{ ...BASE, description }}
        highlighted={false}
        onEdit={() => {}}
        onDuplicate={() => {}}
      />,
    );
    const card = screen.getByRole("article");
    expect(card).toHaveTextContent("Applique Missing.");
    expect(card.textContent).not.toContain("[[");
  });

  it("opens inline rule popups in the description of each Language", () => {
    const e1 = [{ id: "disoriented", name: "Désorienté", description: "S" }];
    const e2 = [{ id: "pierce", name: "Pierce", description: "Q" }];
    const lookup = ruleLookupOf({ states: e1, qualities: e2 });
    const talent: TalentRecord = {
      ...BASE,
      description: {
        fr: "Inflige [[states:disoriented]].",
        en: "Gains [[qualities:pierce|Pierce 2]].",
      },
    };
    const btn = (name: string) => screen.getByRole("button", { name });
    const dlg = (name: string) => screen.getByRole("dialog", { name });
    const { rerender } = render(
      <TalentCard
        talent={talent}
        ruleLookup={lookup}
        highlighted={false}
        onEdit={() => {}}
        onDuplicate={() => {}}
      />,
    );
    const frBtn = btn("Désorienté");
    fireEvent.mouseEnter(frBtn);
    expect(dlg("Désorienté")).toHaveTextContent("S");
    fireEvent.click(frBtn);
    fireEvent.mouseLeave(frBtn);
    expect(dlg("Désorienté")).toHaveAttribute("data-pinned", "true");
    rerender(
      <LanguageContext value="en">
        <TalentCard
          talent={talent}
          ruleLookup={lookup}
          highlighted={false}
          onEdit={() => {}}
          onDuplicate={() => {}}
        />
      </LanguageContext>,
    );
    fireEvent.mouseEnter(btn("Pierce 2"));
    expect(dlg("Pierce")).toHaveTextContent("Q");
  });

  it("labels its badges in the screen Language", () => {
    render(inEnglish({ ...BASE, isCustom: true }));
    expect(screen.getByText("Tier 1")).toBeVisible();
    expect(screen.getByText("Passive")).toBeVisible();
    expect(screen.getByText("Ranked")).toBeVisible();
    expect(screen.getByText("Homebrew")).toBeVisible();
  });
});

describe("TalentCard Edit", () => {
  it("is offered on a Custom talent only", () => {
    const onEdit = vi.fn<(id: string) => void>();
    const { rerender } = render(
      <TalentCard
        talent={BASE}
        highlighted={false}
        onEdit={onEdit}
        onDuplicate={() => {}}
      />,
    );
    expect(screen.queryByRole("button", { name: /Modifier/ })).toBeNull();

    const custom = { ...BASE, isCustom: true, name: "Cran" };
    rerender(
      <TalentCard
        talent={custom}
        highlighted={false}
        onEdit={onEdit}
        onDuplicate={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Modifier Cran" }));
    expect(onEdit).toHaveBeenCalledWith(BASE.id);
  });
});
