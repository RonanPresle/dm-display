import type { TalentRecord } from "@dm-display/shared";
import { Profiler, useContext, useEffect, type ReactNode } from "react";
import {
  act,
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
import { OverlayStackContext, useOverlayStack } from "../hooks/useOverlay";
import {
  PopoverActionsContext,
  PopoverTreeProvider,
  type PopoverActions,
} from "../hooks/usePopoverTree";
import { GoToRulesContext } from "../hooks/useGoToRules";
import { GoToTalentsContext, type TalentFocus } from "../hooks/useGoToTalents";
import { RuleMarkupText, RuleReference } from "./RuleMarkupText";

/** The shell's Escape: closes the topmost Overlay of the stack. */
function Shell(p: { children: ReactNode }) {
  const stack = useOverlayStack();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && stack.closeTop();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [stack]);
  return <OverlayStackContext value={stack}>{p.children}</OverlayStackContext>;
}

const DESC = "Ignores **soak**.\n\n<script>alert(1)</script>";
const ENTRY = { id: "pierce", name: "Pierce", description: DESC };
const q = { type: "quality", label: "Weapon Qualities", entries: [ENTRY] };
const LOOKUP = createRuleLookup({ quality: q });
const mount = (text = "[[quality:pierce]]", onClick?: () => void) =>
  render(
    <Shell>
      <span role="presentation" onClick={onClick}>
        <RuleMarkupText text={text} ruleLookup={LOOKUP} />
      </span>
    </Shell>,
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

  it("opens popover on hover with title and safe markdown", () => {
    mount("Applies [[quality:pierce|Pierce 2]].");
    fireEvent.mouseEnter(btn("Pierce 2"));
    const dialog = dlg();
    expect(btn("Pierce 2")).toHaveAttribute("aria-expanded", "true");
    expect(dialog).toHaveAttribute("data-pinned", "false");
    expect(dialog.querySelector("strong")).toHaveTextContent("soak");
    expect(dialog.querySelector("script")).toBeNull();
    for (const s of ["Pierce", "<script>alert(1)</script>"])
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

  it("closes unpinned popover 200 ms after the pointer leaves", () => {
    vi.useFakeTimers();
    try {
      mount();
      fireEvent.mouseEnter(btn());
      expect(dlg()).toBeInTheDocument();
      fireEvent.mouseLeave(btn());
      act(() => void vi.advanceTimersByTime(150));
      expect(dlg()).toBeInTheDocument();
      act(() => void vi.advanceTimersByTime(60));
      expect(screen.queryByRole("dialog")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the popover when the pointer moves from trigger into it", () => {
    vi.useFakeTimers();
    try {
      mount();
      fireEvent.mouseEnter(btn());
      fireEvent.mouseLeave(btn());
      fireEvent.mouseEnter(dlg());
      act(() => void vi.advanceTimersByTime(500));
      expect(dlg()).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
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
    name: { fr: "Adversaire", en: "Adversary" },
    description: {
      fr: "Utilise [[quality:pierce]].",
      en: "Upgrade difficulty.",
    },
  };
  const tl = createTalentLookup([adv]);
  const markup = (text: string, rl = withTalentLookup(LOOKUP, tl)) => (
    <RuleMarkupText text={text} ruleLookup={rl} />
  );

  it("shows a pinned talent popover in the screen Language, with no switch", () => {
    const inLanguage = (language: "fr" | "en") => (
      <LanguageContext value={language}>
        {markup("[[talents:adversary|Adversary 2]]")}
      </LanguageContext>
    );
    const { rerender } = render(inLanguage("fr"));
    fireEvent.click(btn("Adversary 2"));
    const frDlg = screen.getByRole("dialog", { name: "Adversaire" });
    expect(
      within(frDlg).queryByRole("button", { name: /^(EN|FR)$/ }),
    ).toBeNull();
    rerender(inLanguage("en"));
    const enDlg = screen.getByRole("dialog", { name: "Adversary" });
    expect(enDlg).toHaveTextContent("Upgrade difficulty.");
    expect(enDlg).not.toHaveTextContent("only");
  });

  it("shows the fallback badge and lang on a single-language talent", () => {
    const enOnly: TalentRecord = {
      ...adv,
      id: "solo",
      ranked: false,
      name: { en: "Solo" },
      description: { en: "Only EN." },
    };
    const rl = withTalentLookup(LOOKUP, createTalentLookup([enOnly]));
    render(markup("[[talents:solo]]", rl));
    fireEvent.click(btn("Solo"));
    const d = screen.getByRole("dialog", { name: "Solo" });
    expect(d).toHaveTextContent("EN seul");
    expect(within(d).getByText("Only EN.").closest("[lang]")).toHaveAttribute(
      "lang",
      "en",
    );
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
      description: "Applique [[states:staggered]].",
    };
    const rl = withTalentLookup(
      createRuleLookup({ states }),
      createTalentLookup([t]),
    );
    render(
      <Shell>
        <RuleMarkupText text="[[talents:adversary]]" ruleLookup={rl} />
      </Shell>,
    );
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
      name: "Bricole",
      description: "Effet.",
    };
    const rl = withTalentLookup(LOOKUP, createTalentLookup([adv, custom]));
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
        {markup("[[talents:adversary]]")}
      </LanguageContext>,
    );
    fireEvent.click(btn("Adversary"));
    const d = screen.getByRole("dialog", { name: "Adversary" });
    expect(d).toHaveTextContent("Tier 3");
    expect(d).toHaveTextContent("Passive");
    expect(d).toHaveTextContent("Ranked");
    expect(btn("Close talent")).toBeVisible();
  });
});

describe("nested reference popovers", () => {
  const entries = [
    { id: "a", name: "Alpha", description: "See [[q:b]] and [[q:a]]." },
    { id: "b", name: "Beta", description: "See [[q:c]] and [[q:a]]." },
    { id: "c", name: "Gamma", description: "End." },
    { id: "d", name: "Delta", description: "Alone." },
  ];
  const lookup = createRuleLookup({ q: { type: "q", label: "Q", entries } });
  const popup = (name: string) => screen.getByRole("dialog", { name });
  const gone = (name: string) =>
    expect(screen.queryByRole("dialog", { name })).toBeNull();
  const mountTop = () =>
    render(
      <PopoverTreeProvider resetKey={null}>
        <RuleMarkupText text="[[q:a]] [[q:d]]" ruleLookup={lookup} />
      </PopoverTreeProvider>,
    );
  const open = (root: HTMLElement | Document, name: string) =>
    fireEvent.mouseEnter(
      within(root as HTMLElement).getByRole("button", { name }),
    );

  it("opens a child from a reference inside a popover, down a chain", () => {
    mountTop();
    open(document.body, "Alpha");
    open(popup("Alpha"), "Beta");
    open(popup("Beta"), "Gamma");
    expect(popup("Gamma")).toHaveTextContent("End.");
    expect(popup("Alpha")).toBeVisible();
    expect(popup("Beta")).toBeVisible();
  });

  it("lets the same entry reappear deeper", () => {
    mountTop();
    open(document.body, "Alpha");
    open(popup("Alpha"), "Alpha");
    expect(screen.getAllByRole("dialog", { name: "Alpha" })).toHaveLength(2);
  });

  it("replaces the unpinned sibling and its children", () => {
    mountTop();
    open(document.body, "Alpha");
    open(popup("Alpha"), "Beta");
    open(popup("Alpha"), "Alpha");
    gone("Beta");
    expect(screen.getAllByRole("dialog", { name: "Alpha" })).toHaveLength(2);
    open(document.body, "Delta");
    gone("Alpha");
    expect(popup("Delta")).toBeVisible();
  });

  it("keeps a pinned sibling when another opens", () => {
    mountTop();
    fireEvent.click(btn("Alpha"));
    open(document.body, "Delta");
    expect(popup("Alpha")).toBeVisible();
    expect(popup("Delta")).toBeVisible();
  });

  it("closes a popover and its children with ✕", () => {
    mountTop();
    fireEvent.click(btn("Alpha"));
    open(popup("Alpha"), "Beta");
    fireEvent.click(
      within(popup("Alpha")).getByRole("button", { name: "Fermer la règle" }),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    gone("Alpha");
    gone("Beta");
  });

  it("closes the child when the pointer leaves, keeping a pinned parent", () => {
    vi.useFakeTimers();
    try {
      mountTop();
      fireEvent.click(btn("Alpha"));
      open(popup("Alpha"), "Beta");
      fireEvent.mouseLeave(
        within(popup("Alpha")).getByRole("button", { name: "Beta" }),
      );
      act(() => void vi.advanceTimersByTime(250));
      gone("Beta");
      expect(popup("Alpha")).toBeVisible();
    } finally {
      vi.useRealTimers();
    }
  });

  it("closes unpinned popovers on an outside press, not pinned ones", () => {
    mountTop();
    fireEvent.click(btn("Alpha"));
    open(document.body, "Delta");
    fireEvent.pointerDown(document.body);
    gone("Delta");
    expect(popup("Alpha")).toBeVisible();
  });

  it("pins every ancestor when a nested popover is clicked", () => {
    mountTop();
    open(document.body, "Alpha");
    open(popup("Alpha"), "Beta");
    fireEvent.click(
      within(popup("Alpha")).getByRole("button", { name: "Beta" }),
    );
    expect(popup("Alpha")).toHaveAttribute("data-pinned", "true");
    expect(popup("Beta")).toHaveAttribute("data-pinned", "true");
    fireEvent.pointerDown(document.body);
    expect(popup("Alpha")).toBeVisible();
    expect(popup("Beta")).toBeVisible();
  });

  it("closes a pinned reference and its children on a second click", () => {
    mountTop();
    open(document.body, "Alpha");
    open(popup("Alpha"), "Beta");
    const beta = () =>
      within(popup("Alpha")).getByRole("button", { name: "Beta" });
    fireEvent.click(beta());
    expect(popup("Beta")).toHaveAttribute("data-pinned", "true");
    fireEvent.click(beta());
    gone("Beta");
    expect(popup("Alpha")).toHaveAttribute("data-pinned", "true");
    fireEvent.click(
      screen.getAllByRole("button", { name: "Alpha" })[0] ?? document.body,
    );
    gone("Alpha");
  });
});

describe("popover meta tags", () => {
  const states = createRuleLookup({
    states: {
      type: "states",
      label: "Conditions",
      entries: [
        {
          id: "stunned",
          name: { fr: "Sonné", en: "Stunned" },
          description: "Aucune action.",
        },
      ],
    },
    qualities: {
      type: "qualities",
      label: "Qualities",
      entries: [{ id: "pierce", name: "Pierce", description: "Ignores soak." }],
    },
  });
  const show = (text: string, lang: "fr" | "en") => {
    render(
      <LanguageContext value={lang}>
        <RuleMarkupText text={text} ruleLookup={states} />
      </LanguageContext>,
    );
  };

  it("shows the type tag on a state popover, from the catalog", () => {
    show("[[states:stunned]]", "fr");
    fireEvent.click(btn("Sonné"));
    const d = screen.getByRole("dialog", { name: "Sonné" });
    expect(within(d).getByText("État")).toBeVisible();
  });

  it("labels the quality type tag in English", () => {
    show("[[qualities:pierce]]", "en");
    fireEvent.click(btn("Pierce"));
    const d = screen.getByRole("dialog", { name: "Pierce" });
    expect(within(d).getByText("Quality")).toBeVisible();
  });

  it("shows tier, activation and ranked on a talent, and Homebrew when custom", () => {
    const talent: TalentRecord = {
      id: "brew",
      tier: 2,
      activation: "passive",
      ranked: false,
      isCustom: true,
      source: "CRB p.1",
      name: { fr: "Bricole", en: "Tinker" },
      description: { fr: "Effet.", en: "Effect." },
    };
    const rl = withTalentLookup(LOOKUP, createTalentLookup([talent]));
    render(
      <LanguageContext value="en">
        <RuleMarkupText text="[[talents:brew]]" ruleLookup={rl} />
      </LanguageContext>,
    );
    fireEvent.click(btn("Tinker"));
    const d = screen.getByRole("dialog", { name: "Tinker" });
    expect(within(d).getByText("Tier 2")).toBeVisible();
    expect(within(d).getByText("Passive")).toBeVisible();
    expect(within(d).getByText("Not ranked")).toBeVisible();
    expect(within(d).getByText("Homebrew")).toBeVisible();
  });
});

describe("talent popover go-to link", () => {
  const adv: TalentRecord = {
    id: "adversary",
    tier: 3,
    activation: "passive",
    ranked: true,
    isCustom: false,
    name: { fr: "Adversaire", en: "Adversary" },
    description: { fr: "Utilise [[quality:pierce]].", en: "Upgrade." },
  };
  const rl = withTalentLookup(LOOKUP, createTalentLookup([adv]));
  const text = "[[talents:adversary|Adversary 2]] [[quality:pierce]]";
  const mountTalent = (
    language: "fr" | "en",
    goTo: ((t: TalentFocus) => void) | null,
  ) =>
    render(
      <LanguageContext value={language}>
        <GoToTalentsContext value={goTo}>
          <PopoverTreeProvider resetKey={null}>
            <RuleMarkupText text={text} ruleLookup={rl} />
          </PopoverTreeProvider>
        </GoToTalentsContext>
      </LanguageContext>,
    );

  it("goes to the talent by its name in the screen Language, closing every popover", () => {
    const goTo = vi.fn<(t: TalentFocus) => void>();
    mountTalent("en", goTo);
    fireEvent.click(btn("Adversary 2"));
    fireEvent.click(screen.getByRole("button", { name: "See in Talents" }));
    expect(goTo).toHaveBeenCalledWith({ id: "adversary", name: "Adversary" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows the link in French", () => {
    mountTalent("fr", vi.fn<() => void>());
    fireEvent.click(btn("Adversary 2"));
    expect(
      screen.getByRole("button", { name: "Voir dans Talents" }),
    ).toBeInTheDocument();
  });

  it("has no link where there is no Talents Page", () => {
    mountTalent("fr", null);
    fireEvent.click(btn("Adversary 2"));
    expect(
      screen.queryByRole("button", { name: "Voir dans Talents" }),
    ).toBeNull();
  });
});

describe("RuleMarkupText go-to link", () => {
  const withGoTo = (goTo: (f: { type: string; id: string }) => void) =>
    render(
      <GoToRulesContext value={goTo}>
        <PopoverTreeProvider resetKey={null}>
          <RuleMarkupText text="[[quality:pierce]]" ruleLookup={LOOKUP} />
        </PopoverTreeProvider>
      </GoToRulesContext>,
    );

  it("closes every popover, pinned too, and goes to the entry", () => {
    const goTo = vi.fn<(f: { type: string; id: string }) => void>();
    withGoTo(goTo);
    fireEvent.mouseEnter(btn());
    fireEvent.click(btn());
    fireEvent.click(
      within(dlg()).getByRole("button", { name: "Ouvrir dans les règles" }),
    );
    expect(goTo).toHaveBeenCalledWith({ type: "quality", id: "pierce" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows the link in English", () => {
    render(
      <LanguageContext value="en">
        <GoToRulesContext value={vi.fn<() => void>()}>
          <RuleMarkupText text="[[quality:pierce]]" ruleLookup={LOOKUP} />
        </GoToRulesContext>
      </LanguageContext>,
    );
    fireEvent.mouseEnter(btn());
    expect(
      within(dlg()).getByRole("button", { name: "Open in Rules" }),
    ).toBeInTheDocument();
  });

  it("has no link where there is no drawer to open", () => {
    mount();
    fireEvent.mouseEnter(btn());
    expect(
      within(dlg()).queryByRole("button", { name: "Ouvrir dans les règles" }),
    ).toBeNull();
  });
});

describe("popover store", () => {
  const entries = ["a", "b", "c"].map((id) => ({
    id,
    name: id.toUpperCase(),
    description: "Body.",
  }));
  const lookup = createRuleLookup({ q: { type: "q", label: "Q", entries } });

  it("re-renders only the popover that opens", () => {
    const renders: Record<string, number> = { a: 0, b: 0, c: 0 };
    render(
      <PopoverTreeProvider resetKey={null}>
        {entries.map((e) => (
          <Profiler
            key={e.id}
            id={e.id}
            onRender={() => {
              renders[e.id] = (renders[e.id] ?? 0) + 1;
            }}
          >
            <RuleReference type="q" id={e.id} lookup={lookup} />
          </Profiler>
        ))}
      </PopoverTreeProvider>,
    );
    const before = { ...renders };
    fireEvent.mouseEnter(screen.getByRole("button", { name: "B" }));
    expect(screen.getByRole("dialog", { name: "B" })).toBeInTheDocument();
    expect(renders["b"]).toBeGreaterThan(before["b"] ?? 0);
    expect(renders["a"]).toBe(before["a"]);
    expect(renders["c"]).toBe(before["c"]);
  });

  it("keeps the same actions when the reset key changes", () => {
    const seen: PopoverActions[] = [];
    function Probe() {
      const actions = useContext(PopoverActionsContext);
      if (actions) seen.push(actions);
      return null;
    }
    const tree = (key: string) => (
      <PopoverTreeProvider resetKey={key}>
        <Probe />
      </PopoverTreeProvider>
    );
    const { rerender } = render(tree("combat"));
    rerender(tree("talents"));
    expect(new Set(seen).size).toBe(1);
  });
});
