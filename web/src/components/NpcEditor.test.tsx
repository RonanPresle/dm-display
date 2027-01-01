import { npcSchema } from "@dm-display/shared";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastContext } from "../hooks/useToast";
import { LanguageContext } from "../i18n/useCatalog";
import { fakeApi } from "../test/fakeApi";
import { ruleLookupOf } from "../test/ruleLookup";
import { newNpcDraft } from "../utils/npcDraft";
import { NewNpcEditor, NpcEditor } from "./NpcEditor";

const URL = "/api/worlds/eldoria/npcs/guard";
const GUARD = npcSchema.parse({
  name: "Garde",
  type: "rival",
  characteristics: {
    brawn: 3,
    agility: 2,
    intellect: 2,
    cunning: 2,
    willpower: 2,
    presence: 2,
  },
  soak: 4,
  woundThreshold: 12,
  defense: { melee: 1, ranged: 0 },
  equipment: ["Cor"],
});

const onStale = vi.fn<() => void>();
let api: ReturnType<typeof fakeApi>;
const toast = vi.fn<(message: string) => void>();
const onSaved = vi.fn<(id: string) => void>();
const TALENT = {
  tier: 1,
  activation: "passive" as const,
  ranked: false,
  source: "Table",
  description: "Tient.",
};
const SKILL = { characteristic: "brawn" as const, description: "Frappe." };
const ruleLookup = ruleLookupOf({
  skills: [
    { ...SKILL, id: "brawl", name: "Pugilat" },
    { ...SKILL, id: "forge", name: "Forge" },
  ],
  qualities: [
    { id: "pierce", name: "Perforant", description: "Perce." },
    { id: "defensive", name: "Défensive", description: "Pare." },
  ],
  talents: [
    { ...TALENT, id: "grit", name: "Cran", isCustom: false },
    { ...TALENT, id: "stance", name: "Posture", isCustom: true },
  ],
});
const usage = {
  lists: [],
  worlds: ["eldoria", "frostholm"],
  data: {
    npcs: [],
    combatants: [] as { npcId: string; conditions: string[] }[],
    talents: [],
    states: [],
    qualities: [],
    skills: [],
  },
};
const onDeleted = vi.fn<(id: string) => void>();
const frame = {
  usage,
  onDeleted,
  onMoved: () => {},
  ref: null,
  ruleLookup,
  worlds: ["eldoria", "frostholm"],
  active: true,
  onClose: () => {},
  onStale,
  onSaved,
};

beforeEach(() => {
  api = fakeApi();
  api.serve(URL, { npc: GUARD, warnings: [] }, 200, { ETag: '"v1"' });
  toast.mockClear();
  onSaved.mockClear();
  onDeleted.mockClear();
});

const show = (editor: React.ReactNode) =>
  render(
    <StrictMode>
      <LanguageContext value="fr">
        <ToastContext value={toast}>{editor}</ToastContext>
      </LanguageContext>
    </StrictMode>,
  );

const save = () =>
  userEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
const nameFr = () =>
  screen.findByRole("textbox", { name: "Nom (français, obligatoire)" });

describe("NpcEditor", () => {
  it("saves a rename over the same file, keeping what it does not show", async () => {
    api.serve(`PUT ${URL}`, { npc: GUARD, warnings: [] });
    show(<NpcEditor {...frame} id="eldoria/guard" fetchFn={api.fetch} />);
    await userEvent.type(await nameFr(), " en chef");
    await save();
    expect(api.writes).toMatchObject([
      {
        url: URL,
        ifMatch: '"v1"',
        body: {
          name: { fr: "Garde en chef", en: "" },
          equipment: [{ fr: "Cor", en: "" }],
        },
      },
    ]);
    expect(onSaved).toHaveBeenCalledWith("eldoria/guard");
    expect(toast).toHaveBeenCalledWith("PNJ « Garde » enregistré.");
  });

  it("requires the French name", async () => {
    show(<NpcEditor {...frame} id="eldoria/guard" fetchFn={api.fetch} />);
    await userEvent.clear(await nameFr());
    await save();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Indiquez le nom du PNJ.",
    );
    expect(api.writes).toEqual([]);
  });

  it("creates in the World chosen, under the stem the server answers", async () => {
    api.serve(
      "POST /api/worlds/frostholm/npcs",
      { npc: GUARD, warnings: [] },
      201,
      { Location: "/api/worlds/frostholm/npcs/garde-2" },
    );
    show(
      <NewNpcEditor
        {...frame}
        initial={newNpcDraft("eldoria")}
        fetchFn={api.fetch}
      />,
    );
    await userEvent.type(await nameFr(), "Garde");
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Monde" }),
      "frostholm",
    );
    await save();
    expect(onSaved).toHaveBeenCalledWith("frostholm/garde-2");
  });

  it("offers the strain threshold to a nemesis only", async () => {
    show(<NpcEditor {...frame} id="eldoria/guard" fetchFn={api.fetch} />);
    await nameFr();
    const strain = () =>
      screen.queryByRole("spinbutton", { name: "Seuil de stress" });
    expect(strain()).toBeNull();
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Type" }),
      "nemesis",
    );
    expect(strain()).toHaveValue(12);
  });

  it("offers the Official and the Custom Skills and talents", async () => {
    show(<NpcEditor {...frame} id="eldoria/guard" fetchFn={api.fetch} />);
    await nameFr();
    const offered = (name: string) =>
      within(screen.getByRole("combobox", { name }))
        .getAllByRole("option")
        .map((o) => o.textContent);
    await userEvent.click(screen.getByRole("button", { name: "+ Compétence" }));
    await userEvent.click(screen.getByRole("button", { name: "+ Talent" }));
    expect(offered("Compétence")).toEqual(["—", "Forge", "Pugilat"]);
    expect(offered("Talent")).toEqual(["—", "Cran", "Posture ★"]);
  });

  it("saves the rows chosen, and not the ones removed", async () => {
    api.serve(`PUT ${URL}`, { npc: GUARD, warnings: [] });
    show(<NpcEditor {...frame} id="eldoria/guard" fetchFn={api.fetch} />);
    await nameFr();
    const add = (name: string) =>
      userEvent.click(screen.getByRole("button", { name }));
    await add("+ Compétence");
    await add("+ Compétence");
    const [first, second] = screen.getAllByRole("combobox", {
      name: "Compétence",
    });
    await userEvent.selectOptions(first!, "forge");
    await userEvent.selectOptions(second!, "brawl");
    await userEvent.type(
      screen.getAllByRole("spinbutton", { name: "Rang" })[1]!,
      "2",
    );
    await add("Retirer : Forge");
    await add("+ Talent");
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Talent" }),
      "stance",
    );
    await userEvent.type(
      screen.getByRole("textbox", { name: "Note (français)" }),
      "Tient la porte.",
    );
    await save();
    expect(api.writes[0]?.body).toMatchObject({
      skills: [{ id: "brawl", rank: 2 }],
      talents: [{ id: "stance", note: { fr: "Tient la porte.", en: "" } }],
    });
  });

  it("saves the ability, equipment and notes written", async () => {
    api.serve(`PUT ${URL}`, { npc: GUARD, warnings: [] });
    show(<NpcEditor {...frame} id="eldoria/guard" fetchFn={api.fetch} />);
    await nameFr();
    const click = (name: string) =>
      userEvent.click(screen.getByRole("button", { name }));
    const type = (name: string, text: string) =>
      userEvent.type(screen.getByRole("textbox", { name }), text);
    await click("+ Capacité");
    await type("Nom (français)", "Mur");
    await type("Effet (français)", "**Tient**");
    await click("Retirer : Cor");
    await click("+ Objet");
    await type("Objet (français)", "Lance");
    await type("Notes du MJ (anglais)", "Flees.");
    await save();
    expect(api.writes[0]?.body).toMatchObject({
      abilities: [{ name: { fr: "Mur" }, description: { fr: "**Tient**" } }],
      equipment: [{ fr: "Lance", en: "" }],
      notes: { fr: "", en: "Flees." },
    });
  });

  it("counts the References not found in an ability", async () => {
    show(<NpcEditor {...frame} id="eldoria/guard" fetchFn={api.fetch} />);
    await nameFr();
    await userEvent.click(screen.getByRole("button", { name: "+ Capacité" }));
    // Pasted: typing `[[` would open the picker.
    await userEvent.click(
      screen.getByRole("textbox", { name: "Effet (français)" }),
    );
    await userEvent.paste("Voir [[states:inconnu]].");
    expect(screen.getByText("1 référence introuvable")).toBeInTheDocument();
  });

  it("adds a weapon with a rated quality, and removes one", async () => {
    api.serve(`PUT ${URL}`, { npc: GUARD, warnings: [] });
    show(<NpcEditor {...frame} id="eldoria/guard" fetchFn={api.fetch} />);
    await nameFr();
    const click = (name: string) =>
      userEvent.click(screen.getByRole("button", { name }));
    const choose = (name: string, value: string) =>
      userEvent.selectOptions(screen.getByRole("combobox", { name }), value);
    const type = (role: "textbox" | "spinbutton", name: string, text: string) =>
      userEvent.type(screen.getByRole(role, { name }), text);
    await click("+ Arme");
    await type("textbox", "Nom (français)", "Dague");
    await click("Retirer : Dague");
    await click("+ Arme");
    await type("textbox", "Nom (français)", "Lance");
    await choose("Compétence", "brawl");
    await choose("Portée", "short");
    await type("spinbutton", "Dégâts", "6");
    await type("spinbutton", "Critique", "3");
    await click("+ Qualité");
    await choose("Qualité", "defensive");
    await click("Retirer : Défensive");
    await click("+ Qualité");
    await choose("Qualité", "pierce");
    await type("spinbutton", "Valeur", "2");
    await save();
    expect(api.writes[0]?.body).toHaveProperty("weapons", [
      {
        name: { fr: "Lance", en: "" },
        skill: "brawl",
        damage: 6,
        critical: 3,
        range: "short",
        qualities: [{ id: "pierce", rating: 2 }],
      },
    ]);
  });
});

describe("NpcEditor delete", () => {
  const cite = (world: string, markdown: string) =>
    api.serve(`/api/worlds/${world}/scenario`, {
      scenario: { markdown },
      warnings: [],
    });
  const fighting = (...npcIds: string[]) => ({
    ...usage,
    data: {
      ...usage.data,
      combatants: npcIds.map((npcId) => ({ npcId, conditions: [] })),
    },
  });
  const ask = async (sources = usage) => {
    show(
      <NpcEditor
        {...frame}
        usage={sources}
        id="eldoria/guard"
        fetchFn={api.fetch}
      />,
    );
    await nameFr();
    await userEvent.click(screen.getByRole("button", { name: "Supprimer" }));
    return screen.findByRole("alertdialog");
  };

  it("counts its Combatants and its own World's citations", async () => {
    cite("eldoria", "[[npcs:guard]] puis [[npcs:guard|lui]] [[npcs:other]]");
    cite("frostholm", "[[npcs:guard]]");
    expect(
      await ask(fighting("eldoria/guard", "eldoria/guard", "frostholm/guard")),
    ).toHaveAccessibleName(
      "Supprimer ce PNJ ? 2 combattants en jeu seront retirés. Le scénario y renvoie 2 fois.",
    );
  });

  it("words a single Combatant in the singular", async () => {
    cite("eldoria", "Rien");
    cite("frostholm", "Rien");
    expect(await ask(fighting("eldoria/guard"))).toHaveAccessibleName(
      "Supprimer ce PNJ ? 1 combattant en jeu sera retiré.",
    );
  });

  it("deletes the version opened, then says so", async () => {
    cite("eldoria", "Rien");
    cite("frostholm", "Rien");
    api.serve(`DELETE ${URL}`, null, 204);
    expect(await ask()).toHaveAccessibleName("Supprimer ce PNJ ?");
    await userEvent.click(
      screen.getByRole("button", { name: "Supprimer définitivement" }),
    );
    expect(api.writes).toMatchObject([
      { method: "DELETE", url: URL, ifMatch: '"v1"' },
    ]);
    expect(onDeleted).toHaveBeenCalledWith("eldoria/guard");
    expect(toast).toHaveBeenCalledWith("PNJ « Garde » supprimé.");
  });

  it("is not offered for a new NPC", () => {
    show(<NewNpcEditor {...frame} initial={newNpcDraft("eldoria")} />);
    expect(screen.queryByRole("button", { name: "Supprimer" })).toBeNull();
  });
});
