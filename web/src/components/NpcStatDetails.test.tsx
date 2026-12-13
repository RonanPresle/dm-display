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
import {
  createRuleLookup,
  withTalentLookup,
  type RuleLookup,
} from "../utils/ruleLookup";
import { createTalentLookup } from "../utils/talentLookup";
import { LanguageContext } from "../i18n/useCatalog";
import { NpcStatDetails } from "./NpcStatDetails";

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
  skill: "Melee",
  damage: 4,
  range: "Engaged",
  qualities: [],
};
const P = "[[qualities:pierce|Pierce 2]]";
const S = "[[states:staggered]]";
const nd = (name: string, description: string) => [{ name, description }];
const LOOKUP = createRuleLookup({
  qualities: {
    type: "qualities",
    label: "Qualities",
    entries: [
      { id: "pierce", name: "Pierce", description: "No soak." },
      { id: "vicious", name: "Vicious", description: "Crits." },
    ],
  },
  states: {
    type: "states",
    label: "States",
    entries: [{ id: "staggered", name: "Staggered", description: "No act." }],
  },
});
const renderDetails = (o: Partial<Npc> = {}, rl?: RuleLookup) =>
  render(<NpcStatDetails npc={{ ...BASE_NPC, ...o }} ruleLookup={rl} />);
const btn = (name: string) => screen.getByRole("button", { name });
const dlg = (name: string) => screen.getByRole("dialog", { name });
const regionItems = (name: string) =>
  within(screen.getByRole("region", { name }))
    .getAllByRole("listitem")
    .map((el) => el.textContent);

describe("NpcStatDetails", () => {
  it("renders all six characteristics with their numeric values", () => {
    renderDetails();
    const pairs = within(screen.getByLabelText("Caractéristiques"))
      .getAllByRole("term")
      .map((dt) => `${dt.textContent}:${dt.nextElementSibling?.textContent}`);
    expect(pairs.join(", ")).toBe(
      "Vigueur:4, Agilité:3, Intell.:2, Ruse:5, Volonté:3, Présence:1",
    );
  });

  it("renders ranked and rankless skills without undefined or trailing noise", () => {
    renderDetails({
      skills: [{ name: "Melee (Light)", rank: 2 }, { name: "Brawl" }],
    });
    expect(regionItems("Compétences")).toEqual(["Melee (Light) 2", "Brawl"]);
  });

  it("renders talents with name and description", () => {
    renderDetails({
      talents: [{ name: "Adversary 1", description: "Upgrade checks." }],
    });
    expect(regionItems("Talents")).toEqual(["Adversary 1: Upgrade checks."]);
  });

  it("renders abilities with name and description", () => {
    renderDetails({
      abilities: [{ name: "Darkvision", description: "See in dim light." }],
    });
    expect(regionItems("Capacités")).toEqual(["Darkvision: See in dim light."]);
  });

  it("renders weapons with skill, damage, critical, range, and qualities", () => {
    const sword = {
      ...CLUB,
      name: "Sword",
      damage: 6,
      critical: 3,
      qualities: ["Pierce 2", "Vicious 1"],
    };
    renderDetails({ weapons: [sword] });
    expect(regionItems("Armes")).toEqual([
      "Sword · Melee · Dégâts 6 · Crit. 3 · Engaged (Pierce 2, Vicious 1)",
    ]);
  });

  it("omits weapon critical and qualities when absent or empty", () => {
    renderDetails({ weapons: [CLUB] });
    expect(regionItems("Armes")).toEqual(["Club · Melee · Dégâts 4 · Engaged"]);
  });

  it("renders equipment items when present", () => {
    renderDetails({ equipment: ["Leather armor", "Torch"] });
    expect(regionItems("Équipement")).toEqual(["Leather armor", "Torch"]);
  });

  it("renders DM notes when non-empty", () => {
    renderDetails({ notes: "  Secretly loyal.  " });
    const region = screen.getByRole("region", { name: "Notes du MJ" });
    expect(region).toHaveTextContent("Secretly loyal.");
  });

  it("omits empty optional sections and whitespace-only DM notes", () => {
    renderDetails({ notes: "   \n\t  " });
    expect(screen.queryAllByRole("region")).toEqual([]);
    expect(screen.queryAllByRole("heading")).toEqual([]);
  });

  it("renders weapon qualities as hoverable and pinnable rule popups", () => {
    const q = [P, "[[qualities:vicious|Vicious 1]]"];
    renderDetails({ weapons: [{ ...CLUB, qualities: q }] }, LOOKUP);
    expect(regionItems("Armes")).toEqual([
      "Club · Melee · Dégâts 4 · Engaged (Pierce 2, Vicious 1)",
    ]);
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
    ["talent name", { talents: nd(S, "X") }, "Staggered", "No act."],
    ["talent desc", { talents: nd("Hit", S) }, "Staggered", "No act."],
    ["ability name", { abilities: nd(S, "X") }, "Staggered", "No act."],
    ["ability desc", { abilities: nd("A", P) }, "Pierce 2", "No soak."],
    ["equipment", { equipment: [`Item ${P}`] }, "Pierce 2", "No soak."],
    ["DM notes", { notes: `Starts ${S}.` }, "Staggered", "No act."],
  ])("renders rule popup in %s", (_f, overrides, trigger, body) => {
    renderDetails(overrides, LOOKUP);
    fireEvent.mouseEnter(btn(trigger));
    expect(screen.getByRole("dialog")).toHaveTextContent(body);
  });

  it("hovers, focuses, and pins talent popups with badges and degrades missing talents", async () => {
    const adv: TalentRecord = {
      id: "adversary",
      tier: 3,
      activation: "passive",
      ranked: true,
      source: "CRB",
      isCustom: false,
      fr: { name: "Adversaire", description: "Augmente la **difficulté**." },
      en: { name: "Adversary", description: "Upgrade **difficulty**." },
    };
    const rl = withTalentLookup(LOOKUP, createTalentLookup([adv]), "fr");
    const talents = nd(
      "[[talents:adversary|Adversary 2]]",
      "See [[talents:missing|Missing Talent]].",
    );
    renderDetails({ talents }, rl);
    expect(regionItems("Talents")).toEqual([
      "Adversary 2: See Missing Talent.",
    ]);
    expect(screen.queryByRole("button", { name: "Missing Talent" })).toBeNull();
    const trigger = btn("Adversary 2");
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
    for (const badge of [
      "Adversaire",
      "Tier 3",
      "Passive",
      "Ranked: Yes",
      "CRB",
    ])
      expect(d).toHaveTextContent(badge);
    fireEvent.click(btn("Close talent"));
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
        <NpcStatDetails npc={npc} />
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
