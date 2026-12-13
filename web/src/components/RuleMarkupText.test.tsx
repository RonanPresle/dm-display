import type { TalentRecord } from "@dm-display/shared";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageContext } from "../i18n/useCatalog";
import { createRuleLookup, withTalentLookup } from "../utils/ruleLookup";
import { createTalentLookup } from "../utils/talentLookup";
import { RuleMarkupText } from "./RuleMarkupText";

const DESC = "Ignores **soak**.\n\n<script>alert(1)</script>";
const ENTRY = { id: "pierce", name: "Pierce", description: DESC };
const q = { type: "quality", label: "Weapon Qualities", entries: [ENTRY] };
const LOOKUP = createRuleLookup({ quality: q });
const mount = (text = "[[quality:pierce]]", onClick?: () => void) =>
  render(
    <span role="presentation" onClick={onClick}>
      <RuleMarkupText text={text} ruleLookup={LOOKUP} />
    </span>,
  );
const btn = (name = "Pierce") => screen.getByRole("button", { name });
const dlg = () => screen.getByRole("dialog", { name: "Pierce" });
const pin = (fn = vi.fn<() => void>()) => {
  mount("[[quality:pierce]]", fn);
  fireEvent.mouseEnter(btn());
  fireEvent.click(btn());
  return fn;
};

describe("RuleMarkupText", () => {
  it("renders plain text untouched", () => {
    const { container } = render(<RuleMarkupText text="Deal 3 damage." />);
    expect(container).toHaveTextContent("Deal 3 damage.");
  });

  it("degrades unresolved tokens to display or id without brackets or buttons", () => {
    const raw = "Has [[quality:missing]] and [[quality:gone|Burn 2]].";
    const { container } = render(<RuleMarkupText text={raw} />);
    expect(container).toHaveTextContent("Has missing and Burn 2.");
    expect(container.textContent).not.toContain("[[");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders resolved token as an interactive button using the rule name", () => {
    mount("Applies [[quality:pierce]].");
    const trigger = btn();
    expect(trigger).toHaveAttribute("type", "button");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("aria-pressed", "false");
    expect(trigger).toHaveClass("underline", "decoration-dotted");
  });

  it("renders custom display label for resolved token", () => {
    mount("Applies [[quality:pierce|Pierce 2]].");
    expect(btn("Pierce 2")).toBeInTheDocument();
  });

  it("opens popover on hover with title, type badge, and safe markdown", () => {
    mount("Applies [[quality:pierce|Pierce 2]].");
    fireEvent.mouseEnter(btn("Pierce 2"));
    const dialog = dlg();
    expect(btn("Pierce 2")).toHaveAttribute("aria-expanded", "true");
    expect(dialog).toHaveAttribute("data-pinned", "false");
    expect(dialog.querySelector("strong")).toHaveTextContent("soak");
    expect(dialog.querySelector("script")).toBeNull();
    for (const s of ["Pierce", "Weapon Qualities", "<script>alert(1)</script>"])
      expect(dialog).toHaveTextContent(s);
  });

  it("shows a rule in the screen Language, marking French-only text", () => {
    const stunned = {
      id: "stunned",
      name: { fr: "Sonné", en: "Stunned" },
      description: "Aucune action.",
    };
    const lookup = createRuleLookup({
      state: { type: "state", label: "States", entries: [stunned] },
    });
    render(
      <LanguageContext value="en">
        <RuleMarkupText text="Is [[state:stunned]]." ruleLookup={lookup} />
      </LanguageContext>,
    );
    fireEvent.mouseEnter(btn("Stunned"));
    const dialog = screen.getByRole("dialog", { name: "Stunned" });
    expect(dialog).toHaveTextContent("FR only");
    expect(
      within(dialog).getByText("Aucune action.").closest("[lang]"),
    ).toHaveAttribute("lang", "fr");
  });

  it("closes unpinned popover on mouseleave", () => {
    mount();
    fireEvent.mouseEnter(btn());
    expect(dlg()).toBeInTheDocument();
    fireEvent.mouseLeave(btn());
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens popover on focus and closes on blur when unpinned", async () => {
    mount();
    fireEvent.focus(btn());
    expect(dlg()).toBeInTheDocument();
    fireEvent.blur(btn());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("pins popover on click without bubbling so mouseleave keeps it open", () => {
    const onParentClick = pin();
    expect(onParentClick).not.toHaveBeenCalled();
    expect(btn()).toHaveAttribute("aria-pressed", "true");
    fireEvent.mouseLeave(btn());
    expect(dlg()).toHaveAttribute("data-pinned", "true");
  });

  it.each([
    ["second trigger click", () => fireEvent.click(btn())],
    ["Escape key", () => fireEvent.keyDown(document, { key: "Escape" })],
    ["outside press", () => fireEvent.pointerDown(document.body)],
    ["close button", () => fireEvent.click(btn("Fermer la règle"))],
  ])("dismisses and unpins popover on %s without bubbling", (_via, dismiss) => {
    const onParentClick = pin();
    dismiss();
    expect(onParentClick).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(btn()).toHaveAttribute("aria-pressed", "false");
  });

  const adv: TalentRecord = {
    id: "adversary",
    tier: 3,
    activation: "passive",
    ranked: true,
    isCustom: false,
    fr: { name: "Adversaire", description: "Utilise [[quality:pierce]]." },
    en: { name: "Adversary", description: "Upgrade difficulty." },
  };
  const tl = createTalentLookup([adv]);

  it("toggles FR/EN inside a pinned talent popover and resets on global change", () => {
    const { rerender } = render(
      <RuleMarkupText
        text="[[talents:adversary|Adversary 2]]"
        ruleLookup={withTalentLookup(LOOKUP, tl, "fr")}
      />,
    );
    fireEvent.click(btn("Adversary 2"));
    const frDlg = screen.getByRole("dialog", { name: "Adversaire" });
    fireEvent.click(within(frDlg).getByRole("button", { name: "EN" }));
    const enDlg = screen.getByRole("dialog", { name: "Adversary" });
    expect(enDlg).toHaveTextContent("Upgrade difficulty.");
    expect(enDlg).toHaveTextContent("Rang 3");
    rerender(
      <RuleMarkupText
        text="[[talents:adversary|Adversary 2]]"
        ruleLookup={withTalentLookup(LOOKUP, tl, "en")}
      />,
    );
    expect(screen.getByRole("dialog", { name: "Adversary" })).toBeVisible();
    rerender(
      <RuleMarkupText
        text="[[talents:adversary|Adversary 2]]"
        ruleLookup={withTalentLookup(LOOKUP, tl, "fr")}
      />,
    );
    expect(screen.getByRole("dialog", { name: "Adversaire" })).toBeVisible();
  });

  it("hides toggle and shows fallback badge on single-language talent", () => {
    const enOnly: TalentRecord = {
      ...adv,
      id: "solo",
      ranked: false,
      fr: undefined,
      en: { name: "Solo", description: "Only EN." },
    };
    const rl = withTalentLookup(LOOKUP, createTalentLookup([enOnly]), "fr");
    render(<RuleMarkupText text="[[talents:solo]]" ruleLookup={rl} />);
    fireEvent.click(btn("Solo"));
    const d = screen.getByRole("dialog", { name: "Solo" });
    expect(within(d).queryByRole("button", { name: /^(EN|FR)$/ })).toBeNull();
    expect(d).toHaveTextContent("EN seul");
    expect(d).toHaveTextContent("Non cumulable");
  });

  it("opens nested interactive rule popup inside an open talent popover", () => {
    const states = {
      type: "states",
      label: "States",
      entries: [{ id: "staggered", name: "Staggered", description: "No act." }],
    };
    const t: TalentRecord = {
      ...adv,
      fr: { name: "Adversaire", description: "Applique [[states:staggered]]." },
    };
    const rl = withTalentLookup(
      createRuleLookup({ states }),
      createTalentLookup([t]),
      "fr",
    );
    render(<RuleMarkupText text="[[talents:adversary]]" ruleLookup={rl} />);
    fireEvent.click(btn("Adversaire"));
    const parent = screen.getByRole("dialog", { name: "Adversaire" });
    fireEvent.click(within(parent).getByRole("button", { name: "Staggered" }));
    expect(screen.getByRole("dialog", { name: "Staggered" })).toHaveTextContent(
      "No act.",
    );
    expect(parent).toBeVisible();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Staggered" })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Adversaire" })).toBeVisible();
  });

  it("shows Maison badge in talent popover only when talent is custom", () => {
    const custom: TalentRecord = {
      ...adv,
      id: "homebrew",
      isCustom: true,
      fr: { name: "Bricole", description: "Effet." },
    };
    const rl = withTalentLookup(
      LOOKUP,
      createTalentLookup([adv, custom]),
      "fr",
    );
    render(
      <RuleMarkupText
        text="[[talents:homebrew]] [[talents:adversary]]"
        ruleLookup={rl}
      />,
    );
    fireEvent.click(btn("Bricole"));
    const customDlg = screen.getByRole("dialog", { name: "Bricole" });
    expect(within(customDlg).getByText("Maison")).toBeVisible();
    fireEvent.click(btn("Adversaire"));
    const officialDlg = screen.getByRole("dialog", { name: "Adversaire" });
    expect(within(officialDlg).queryByText("Maison")).toBeNull();
  });

  it("labels the talent popover in the screen Language", () => {
    render(
      <LanguageContext value="en">
        <RuleMarkupText
          text="[[talents:adversary]]"
          ruleLookup={withTalentLookup(LOOKUP, tl, "fr")}
        />
      </LanguageContext>,
    );
    fireEvent.click(btn("Adversaire"));
    const d = screen.getByRole("dialog", { name: "Adversaire" });
    expect(d).toHaveTextContent("Tier 3");
    expect(d).toHaveTextContent("Passive");
    expect(d).toHaveTextContent("Ranked");
    expect(within(d).getByRole("button", { name: "EN" })).toHaveAttribute(
      "title",
      "Switch to EN",
    );
    expect(btn("Close talent")).toBeVisible();
  });
});
