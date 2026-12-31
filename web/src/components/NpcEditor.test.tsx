import { npcSchema } from "@dm-display/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastContext } from "../hooks/useToast";
import { LanguageContext } from "../i18n/useCatalog";
import { fakeApi } from "../test/fakeApi";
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

let api: ReturnType<typeof fakeApi>;
const toast = vi.fn<(message: string) => void>();
const onSaved = vi.fn<(id: string) => void>();
const frame = {
  ref: null,
  worlds: ["eldoria", "frostholm"],
  active: true,
  onClose: () => {},
  onSaved,
};

beforeEach(() => {
  api = fakeApi();
  api.serve(URL, { npc: GUARD, warnings: [] }, 200, { ETag: '"v1"' });
  toast.mockClear();
  onSaved.mockClear();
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
          equipment: ["Cor"],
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
});
