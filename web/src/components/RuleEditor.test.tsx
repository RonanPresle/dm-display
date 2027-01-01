import type { SkillEntry } from "@dm-display/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RuleKind } from "../api/client";
import { ToastContext } from "../hooks/useToast";
import { LanguageContext } from "../i18n/useCatalog";
import { fakeApi } from "../test/fakeApi";
import { ruleLookupOf } from "../test/ruleLookup";
import type { UsageSources } from "../utils/usageSources";
import { NewRuleEditor, RuleEditor } from "./RuleEditor";

const STEALTH: SkillEntry = {
  id: "stealth",
  name: { fr: "Discrétion", en: "Stealth" },
  characteristic: "agility",
  source: "core",
};

const onStale = vi.fn<() => void>();
let api: ReturnType<typeof fakeApi>;
const toast = vi.fn<(message: string) => void>();
const onSaved = vi.fn<(kind: RuleKind, id: string) => void>();
const onClose = vi.fn<() => void>();
const onDeleted = vi.fn<(kind: RuleKind, id: string) => void>();
const NO_USAGE: UsageSources = {
  lists: [{ isLoading: false, error: null }],
  worlds: [],
  data: {
    npcs: [],
    combatants: [],
    talents: [],
    states: [],
    qualities: [],
    skills: [],
  },
};

beforeEach(() => {
  api = fakeApi();
  vi.clearAllMocks();
});

const frame = () => ({
  ref: null,
  ruleLookup: ruleLookupOf({ skills: [STEALTH] }),
  onClose,
  onStale,
  onSaved,
  fetchFn: api.fetch,
});
const inShell = (editor: React.ReactNode) =>
  render(
    <StrictMode>
      <LanguageContext value="fr">
        <ToastContext value={toast}>{editor}</ToastContext>
      </LanguageContext>
    </StrictMode>,
  );
const edit = (kind: RuleKind, id: string, usage = NO_USAGE) =>
  inShell(
    <RuleEditor
      {...frame()}
      kind={kind}
      id={id}
      usage={usage}
      onDeleted={onDeleted}
    />,
  );
const create = (kind: RuleKind, sourceId: string | null = null) =>
  inShell(<NewRuleEditor {...frame()} kind={kind} sourceId={sourceId} />);

const field = (name: string) => screen.getByRole("textbox", { name });
const nameFr = () => field("Nom en français (obligatoire)");
const characteristic = () =>
  screen.queryByRole("combobox", { name: "Caractéristique" });
const save = () =>
  userEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

describe("NewRuleEditor", () => {
  it.each([
    ["states", "Nouvel état maison", "common/rules/states.json"],
    ["qualities", "Nouvelle qualité maison", "common/rules/qualities.json"],
    ["skills", "Nouvelle compétence maison", "common/skills.json"],
  ] as const)(
    "titles the %s editor and names its file",
    (kind, title, file) => {
      create(kind);
      expect(screen.getByRole("dialog", { name: title })).toHaveTextContent(
        file,
      );
    },
  );

  it("offers a characteristic on a Skill, and no rating on a quality", () => {
    const skill = create("skills");
    expect(characteristic()).toHaveValue("brawn");
    skill.unmount();
    create("qualities");
    expect(characteristic()).not.toBeInTheDocument();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
  });

  it("starts a duplicated Skill from its source", () => {
    create("skills", "stealth");
    expect(nameFr()).toHaveValue("Discrétion (maison)");
    expect(field("Nom en anglais")).toHaveValue("Stealth (homebrew)");
    expect(characteristic()).toHaveValue("agility");
  });

  it("asks for the French name before saving", async () => {
    create("states");
    await save();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Indiquez au moins le nom en français.",
    );
    expect(api.writes).toEqual([]);
  });

  it("saves a state, then says so", async () => {
    api.serve(
      "POST /api/states",
      {
        state: { id: "sonne", name: "Sonné", description: "Titube." },
        warnings: [],
      },
      201,
      { ETag: '"v1"' },
    );
    create("states");
    await userEvent.type(nameFr(), "Sonné");
    await userEvent.type(field("Description en français"), "Titube.");
    await save();
    expect(toast).toHaveBeenCalledWith("Règle « Sonné » enregistrée.");
    expect(onSaved).toHaveBeenCalledWith("states", "sonne");
  });
});

describe("RuleEditor", () => {
  it("opens a Custom quality and marks a broken Reference in its preview", async () => {
    api.serve(
      "/api/qualities/sharp",
      {
        quality: {
          id: "sharp",
          name: "Aigu",
          description: "Voir [[states:absent|absent]].",
        },
        warnings: [],
      },
      200,
      { ETag: '"v1"' },
    );
    edit("qualities", "sharp");
    expect(
      await screen.findByRole("dialog", {
        name: "Modifier la qualité maison",
      }),
    ).toBeInTheDocument();
    expect(await screen.findByTitle("Introuvable")).toHaveTextContent("absent");
    expect(nameFr()).toHaveValue("Aigu");
  });
});

describe("RuleEditor Delete", () => {
  const npc = (
    id: string,
    over: Partial<UsageSources["data"]["npcs"][number]>,
  ) => ({
    id,
    world: "eldoria",
    filename: `${id}.json`,
    name: id,
    skills: [],
    talents: [],
    abilities: [],
    equipment: [],
    weapons: [],
    ...over,
  });
  const blade = {
    name: "Lame",
    skill: "stealth",
    qualities: [{ id: "sharp" }],
  };
  const holder = (...conditions: string[]) => ({
    npcId: "ana",
    conditions,
  });
  const citing = (id: string, type: RuleKind) => ({
    id: "grit",
    name: "Cran",
    description: `Voir [[${type}:${id}]].`,
  });
  const URLS = {
    states: "/api/states/dazed",
    qualities: "/api/qualities/sharp",
    skills: "/api/skills/stealth",
  } as const;
  const RULE = { id: "dazed", name: "Sonné", description: "Titube." };
  const REPLIES = {
    states: { state: RULE, warnings: [] },
    qualities: { quality: { ...RULE, id: "sharp" }, warnings: [] },
    skills: { skill: { ...STEALTH, source: undefined }, warnings: [] },
  };
  const click = (name: string) =>
    userEvent.click(screen.getByRole("button", { name }));
  const open = async (
    kind: RuleKind,
    data: Partial<UsageSources["data"]> = {},
  ) => {
    api.serve(URLS[kind], REPLIES[kind], 200, { ETag: '"v1"' });
    const id = URLS[kind].split("/").at(-1) ?? "";
    edit(kind, id, { ...NO_USAGE, data: { ...NO_USAGE.data, ...data } });
    await screen.findByRole("textbox", {
      name: "Nom en français (obligatoire)",
    });
  };
  const asked = async () => {
    await click("Supprimer");
    return screen.findByRole("alertdialog");
  };

  it.each<[string, RuleKind, Partial<UsageSources["data"]>, string]>([
    ["nothing uses", "states", {}, "Supprimer cette règle ?"],
    [
      "one Combatant has",
      "states",
      { combatants: [holder("dazed"), holder("prone")] },
      "Supprimer cette règle ? Elle est utilisée 1 fois (PNJ, armes ou combattants).",
    ],
    [
      "two weapons carry",
      "qualities",
      { npcs: [npc("ana", { weapons: [blade, blade] })] },
      "Supprimer cette règle ? Elle est utilisée 2 fois (PNJ, armes ou combattants).",
    ],
    [
      "an NPC and its weapon use, and one text cites",
      "skills",
      {
        npcs: [npc("ana", { skills: [{ id: "stealth" }], weapons: [blade] })],
        talents: [citing("stealth", "skills")],
      },
      "Supprimer cette règle ? Elle est utilisée 2 fois (PNJ, armes ou combattants). 1 lien dans les textes ne mènera plus nulle part.",
    ],
    [
      "two texts cite",
      "states",
      {
        talents: [citing("dazed", "states"), citing("dazed", "states")],
      },
      "Supprimer cette règle ? 2 liens dans les textes ne mèneront plus nulle part.",
    ],
  ])("counts what %s before asking", async (_, kind, data, question) => {
    await open(kind, data);
    expect(await asked()).toHaveAccessibleName(question);
    expect(api.writes).toEqual([]);
  });

  it("deletes the version it opened, then says so", async () => {
    api.serve(`DELETE ${URLS.states}`, null, 204);
    await open("states");
    await asked();
    await click("Supprimer définitivement");

    expect(api.writes).toMatchObject([{ method: "DELETE", ifMatch: '"v1"' }]);
    expect(toast).toHaveBeenCalledWith("Règle « Sonné » supprimée.");
    expect(onDeleted).toHaveBeenCalledWith("states", "dazed");
  });
});
