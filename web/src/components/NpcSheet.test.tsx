import {
  npcSchema,
  type Npc,
  type NpcWeapon,
  type TalentRecord,
} from "@dm-display/shared";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { RuleLookup } from "../utils/ruleLookup";
import { ruleLookupOf } from "../test/ruleLookup";
import { LanguageContext } from "../i18n/useCatalog";
import { NpcSheet } from "./NpcSheet";

const BASE_NPC: Npc = npcSchema.parse({
  name: "Goblin",
  type: "minion",
  characteristics: {
    brawn: 4,
    agility: 3,
    intellect: 2,
    cunning: 5,
    willpower: 3,
    presence: 1,
  },
  soak: 2,
  woundThreshold: 5,
  defense: { melee: 0, ranged: 0 },
});
const CLUB: NpcWeapon = {
  name: "Club",
  skill: "melee",
  damage: 4,
  range: "engaged",
  qualities: [],
};
const P = "[[qualities:pierce|Pierce 2]]";
const S = "[[states:staggered]]";
const ADV: TalentRecord = {
  id: "adversary",
  tier: 3,
  activation: "passive",
  ranked: true,
  source: "CRB",
  isCustom: false,
  name: { fr: "Adversaire", en: "Adversary" },
  description: {
    fr: "Augmente la **difficulté**.",
    en: "Upgrade **difficulty**.",
  },
};
const nd = (name: string, description: string) => [{ name, description }];
const SKILLS = [
  {
    id: "melee",
    name: { fr: "Mêlée", en: "Melee" },
    characteristic: "brawn",
    description: "Close combat.",
  },
  {
    id: "brawl",
    name: "Bagarre",
    characteristic: "brawn",
    description: "Fists.",
  },
] as const;
const RULES = {
  qualities: [
    { id: "pierce", name: "Pierce", description: "No soak." },
    { id: "vicious", name: "Vicious", description: "Crits." },
  ],
  states: [{ id: "staggered", name: "Staggered", description: "No act." }],
  skills: SKILLS,
};
const LOOKUP = ruleLookupOf(RULES);
const SKILL_LOOKUP = ruleLookupOf({ skills: SKILLS });
const renderDetails = (o: Partial<Npc> = {}, rl?: RuleLookup) =>
  render(<NpcSheet npc={{ ...BASE_NPC, ...o }} ruleLookup={rl} />);
const btn = (name: string) => screen.getByRole("button", { name });
const dlg = (name: string) => screen.getByRole("dialog", { name });
const regionItems = (name: string) =>
  within(screen.getByRole("region", { name }))
    .getAllByRole("listitem")
    .map((el) => el.textContent);

describe("NpcSheet", () => {
  it("renders all six characteristics with their numeric values", () => {
    renderDetails();
    const pairs = within(screen.getByLabelText("Caractéristiques"))
      .getAllByRole("term")
      .map((dt) => `${dt.textContent}:${dt.nextElementSibling?.textContent}`);
    expect(pairs.join(", ")).toBe(
      "Vigueur:4, Agilité:3, Intell.:2, Ruse:5, Volonté:3, Présence:1",
    );
  });

  it("fits as many characteristic columns as its width allows (58px each)", () => {
    renderDetails();
    const grid = screen.getByLabelText("Caractéristiques");
    expect(grid.className).toContain(
      "grid-cols-[repeat(auto-fit,minmax(58px,1fr))]",
    );
  });

  it("renders sections in order: skills, Talents, Capacités, Armes, Équipement, Notes du MJ", () => {
    renderDetails(
      {
        skills: [{ id: "brawl" }],
        talents: [{ id: "adversary", rank: 1 }],
        abilities: [{ name: "Fast", description: "Quick" }],
        weapons: [CLUB],
        equipment: ["Rope"],
        notes: "Beware",
      },
      LOOKUP,
    );
    expect(
      screen.getAllByRole("region").map((r) => r.getAttribute("aria-label")),
    ).toEqual([
      "Compétences",
      "Talents",
      "Capacités",
      "Armes",
      "Équipement",
      "Notes du MJ",
    ]);
  });

  it("renders Skill names from the Skills list, ranked or not, in file order", () => {
    renderDetails(
      { skills: [{ id: "melee", rank: 2 }, { id: "brawl" }, { id: "ghost" }] },
      LOOKUP,
    );
    expect(regionItems("Compétences")).toEqual(["Mêlée 2", "Bagarre", "ghost"]);
  });

  it("opens a Skill's popover with its characteristic and description", () => {
    renderDetails({ skills: [{ id: "melee", rank: 2 }] }, SKILL_LOOKUP);
    fireEvent.mouseEnter(btn("Mêlée 2"));
    expect(dlg("Mêlée")).toHaveTextContent("Vigueur");
    expect(dlg("Mêlée")).toHaveTextContent("Close combat.");
  });

  it("renders a talent as a reference with its rank, then the note", () => {
    const rl = ruleLookupOf({ ...RULES, talents: [ADV] });
    renderDetails(
      { talents: [{ id: "adversary", rank: 2, note: "Vs. les PJ." }] },
      rl,
    );
    expect(regionItems("Talents")).toEqual(["Adversaire 2 Vs. les PJ."]);
    fireEvent.mouseEnter(btn("Adversaire 2"));
    expect(dlg("Adversaire")).toHaveTextContent("Augmente la difficulté.");
  });

  it("renders the talent's own description when the NPC gives no note", () => {
    const rl = ruleLookupOf({ ...RULES, talents: [ADV] });
    renderDetails({ talents: [{ id: "adversary", rank: 1 }] }, rl);
    expect(regionItems("Talents")).toEqual([
      "Adversaire 1Augmente la difficulté.",
    ]);
  });

  it("keeps the talent's description nodes across a re-render", () => {
    const rl = ruleLookupOf({ ...RULES, talents: [ADV] });
    const tree = () => (
      <LanguageContext value="fr">
        <NpcSheet
          npc={{ ...BASE_NPC, talents: [{ id: "adversary", rank: 1 }] }}
          ruleLookup={rl}
        />
      </LanguageContext>
    );
    const { rerender } = render(tree());
    const strong = screen.getByText("difficulté");
    rerender(tree());
    expect(screen.getByText("difficulté")).toBe(strong);
  });

  it("shows an unknown talent id raw, with its rank and note", () => {
    renderDetails({ talents: [{ id: "ghost", rank: 2, note: "N." }] }, LOOKUP);
    expect(regionItems("Talents")).toEqual(["ghost 2 N."]);
  });

  it("renders abilities with name and description", () => {
    renderDetails({
      abilities: [{ name: "Darkvision", description: "See in dim light." }],
    });
    expect(regionItems("Capacités")).toEqual(["Darkvision: See in dim light."]);
  });

  it("formats the Markdown of abilities, talent notes and GM notes", () => {
    renderDetails({
      abilities: [{ name: "Cri", description: "**Brutal** et _sourd_." }],
      talents: [{ id: "x", note: "**Rare**" }],
      notes: "Fuit à **0**.\nRevient.",
    });
    for (const [text, tag] of [
      ["Brutal", "STRONG"],
      ["sourd", "EM"],
      ["Rare", "STRONG"],
      ["0", "STRONG"],
    ] as const)
      expect(screen.getByText(text, { selector: "li *, p *" }).tagName).toBe(
        tag,
      );
    expect(screen.queryByText(/\*\*/)).toBeNull();
  });

  it("falls back to French with no badge when a text has no English", () => {
    const abilities = [
      { name: { fr: "Vision", en: "Sight" }, description: "Voit." },
    ];
    render(
      <LanguageContext value="en">
        <NpcSheet npc={{ ...BASE_NPC, abilities }} />
      </LanguageContext>,
    );
    const item = within(screen.getByRole("region", { name: "Abilities" }));
    expect(item.getByText("Sight")).toHaveAttribute("lang", "en");
    expect(item.getByText("Voit.").closest("[lang]")).toHaveAttribute(
      "lang",
      "fr",
    );
    expect(screen.queryByText(/FR/)).toBeNull();
  });

  it("renders weapons with Skill, damage, critical, translated range and qualities", () => {
    const sword = {
      ...CLUB,
      name: "Sword",
      damage: 6,
      critical: 3,
      range: "long" as const,
      qualities: [{ id: "pierce", rating: 2 }, { id: "vicious" }],
    };
    renderDetails({ weapons: [sword] }, LOOKUP);
    expect(regionItems("Armes")).toEqual([
      "Sword · Mêlée · Dégâts 6 · Crit. 3 · Longue (Pierce 2, Vicious)",
    ]);
  });

  it("shows an unknown Skill or quality id raw", () => {
    const w = {
      ...CLUB,
      skill: "ghost",
      qualities: [{ id: "zap", rating: 1 }],
    };
    renderDetails({ weapons: [w] }, LOOKUP);
    expect(regionItems("Armes")).toEqual([
      "Club · ghost · Dégâts 4 · Engagé (zap 1)",
    ]);
  });

  it("omits weapon critical and qualities when absent or empty", () => {
    renderDetails({ weapons: [CLUB] }, LOOKUP);
    expect(regionItems("Armes")).toEqual(["Club · Mêlée · Dégâts 4 · Engagé"]);
  });

  it("renders equipment items on one line when present", () => {
    renderDetails({ equipment: ["Leather armor", "Torch"] });
    expect(regionItems("Équipement")).toEqual(["Leather armor · Torch"]);
  });

  it("renders DM notes when non-empty", () => {
    renderDetails({ notes: "  Secretly loyal.  " });
    const region = screen.getByRole("region", { name: "Notes du MJ" });
    expect(region).toHaveTextContent("Secretly loyal.");
  });

  it.each([[""], ["  \n "], [{ fr: " " }]])(
    "omits the DM notes section for blank notes %j",
    (notes) => {
      renderDetails({ notes });
      expect(screen.queryByRole("region", { name: "Notes du MJ" })).toBeNull();
    },
  );

  it("omits empty optional sections", () => {
    renderDetails();
    expect(screen.queryAllByRole("region")).toEqual([]);
    expect(screen.queryAllByRole("heading")).toEqual([]);
  });

  it("renders weapon qualities as hoverable and pinnable rule popups", () => {
    const q = [
      { id: "pierce", rating: 2 },
      { id: "vicious", rating: 1 },
    ];
    renderDetails({ weapons: [{ ...CLUB, qualities: q }] }, LOOKUP);
    const pierce = btn("Pierce 2");
    expect(btn("Vicious 1")).toBeVisible();
    fireEvent.mouseEnter(pierce);
    expect(dlg("Pierce")).toHaveAttribute("data-pinned", "false");
    expect(dlg("Pierce")).toHaveTextContent("No soak.");
    fireEvent.click(pierce);
    fireEvent.mouseLeave(pierce);
    expect(dlg("Pierce")).toHaveAttribute("data-pinned", "true");
  });

  it.each<[string, Partial<Npc>, string, string]>([
    [
      "talent note",
      { talents: [{ id: "x", note: S }] },
      "Staggered",
      "No act.",
    ],
    ["ability name", { abilities: nd(S, "X") }, "Staggered", "No act."],
    ["ability desc", { abilities: nd("A", P) }, "Pierce 2", "No soak."],
    ["equipment", { equipment: [`Item ${P}`] }, "Pierce 2", "No soak."],
    ["DM notes", { notes: `Starts ${S}.` }, "Staggered", "No act."],
  ])("renders rule popup in %s", (_f, overrides, trigger, body) => {
    renderDetails(overrides, LOOKUP);
    fireEvent.mouseEnter(btn(trigger));
    expect(screen.getByRole("dialog")).toHaveTextContent(body);
  });

  it("hovers, focuses, and pins talent popups with badges", async () => {
    const rl = ruleLookupOf({ ...RULES, talents: [ADV] });
    renderDetails({ talents: [{ id: "adversary", rank: 2 }] }, rl);
    const trigger = btn("Adversaire 2");
    fireEvent.focus(trigger);
    expect(dlg("Adversaire")).toBeVisible();
    fireEvent.blur(trigger);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fireEvent.mouseEnter(trigger);
    fireEvent.click(trigger);
    fireEvent.mouseLeave(trigger);
    const d = dlg("Adversaire");
    expect(d).toHaveAttribute("data-pinned", "true");
    expect(d.querySelector("strong")).toHaveTextContent("difficulté");
    for (const badge of ["Adversaire", "Rang 3", "Passif", "Cumulable"])
      expect(d).toHaveTextContent(badge);
    fireEvent.click(btn("Fermer le talent"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows the NPC sheet in English when the Language is English", () => {
    const npc = {
      ...BASE_NPC,
      weapons: [{ ...CLUB, critical: 3 }],
      notes: "Secretly loyal.",
    };
    render(
      <LanguageContext value="en">
        <NpcSheet npc={npc} ruleLookup={LOOKUP} />
      </LanguageContext>,
    );
    expect(screen.getByLabelText("Characteristics")).toHaveTextContent(
      /Brawn.*Agility.*Intellect.*Cunning.*Willpower.*Presence/,
    );
    expect(regionItems("Weapons")).toEqual([
      "Club · Melee · Damage 4 · Crit. 3 · Engaged",
    ]);
    expect(screen.getByRole("region", { name: "GM notes" })).toBeVisible();
  });
});
