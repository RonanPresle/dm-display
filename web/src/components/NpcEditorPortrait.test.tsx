import { npcSchema } from "@dm-display/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastContext } from "../hooks/useToast";
import { LanguageContext } from "../i18n/useCatalog";
import { fakeApi } from "../test/fakeApi";
import { ruleLookupOf } from "../test/ruleLookup";
import { newNpcDraft } from "../utils/npcDraft";
import { NewNpcEditor, NpcEditor } from "./NpcEditor";

const URL_ENTRY = "/api/worlds/eldoria/npcs/guard";
const UPLOAD = "/api/worlds/eldoria/images/pnj?name=face.png";
const GUARD = npcSchema.parse({
  name: "Garde",
  type: "rival",
  characteristics: {
    brawn: 2,
    agility: 2,
    intellect: 2,
    cunning: 2,
    willpower: 2,
    presence: 2,
  },
  soak: 2,
  woundThreshold: 10,
  defense: { melee: 0, ranged: 0 },
  portrait: "pnj/guard.png",
});
const face = new File(["png"], "face.png", { type: "image/png" });

const onStale = vi.fn<() => void>();
let api: ReturnType<typeof fakeApi>;
const NO_DATA = {
  npcs: [],
  combatants: [],
  talents: [],
  states: [],
  qualities: [],
  skills: [],
};
const frame = {
  ref: null,
  ruleLookup: ruleLookupOf({}),
  worlds: ["eldoria"],
  active: true,
  onClose: () => {},
  onStale,
  onSaved: () => {},
};

beforeEach(() => {
  api = fakeApi();
  api.serve(URL_ENTRY, { npc: GUARD, warnings: [] }, 200, { ETag: '"v1"' });
  api.serve(`PUT ${URL_ENTRY}`, { npc: GUARD, warnings: [] });
  api.serve(`POST ${UPLOAD}`, { path: "pnj/face.png" }, 201);
  // jsdom has no object URLs.
  URL.createObjectURL = (file) => `blob:${file instanceof File && file.name}`;
  URL.revokeObjectURL = () => {};
});

const show = (editor: React.ReactNode) =>
  render(
    <StrictMode>
      <LanguageContext value="fr">
        <ToastContext value={() => {}}>{editor}</ToastContext>
      </LanguageContext>
    </StrictMode>,
  );

const edit = async () => {
  show(
    <NpcEditor
      {...frame}
      usage={{ lists: [], worlds: [], data: NO_DATA }}
      onDeleted={() => {}}
      onMoved={() => {}}
      id="eldoria/guard"
      fetchFn={api.fetch}
    />,
  );
  await screen.findByRole("img", { name: "Portrait" });
};
const image = () => screen.queryByRole("img", { name: "Portrait" });
const click = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));
const choose = () =>
  userEvent.upload(
    screen.getByLabelText("Portrait", { selector: "input" }),
    face,
  );

describe("NPC portrait", () => {
  it("previews a chosen image without uploading it", async () => {
    await edit();
    expect(image()).toHaveAttribute(
      "src",
      "/api/worlds/eldoria/images/pnj/guard.png",
    );
    await choose();
    expect(image()).toHaveAttribute("src", "blob:face.png");
    expect(api.writes).toEqual([]);
  });

  it("uploads the chosen image, then saves the NPC with its path", async () => {
    await edit();
    await choose();
    await click("Enregistrer");
    expect(api.writes).toMatchObject([
      { method: "POST", url: UPLOAD },
      { method: "PUT", body: { portrait: "pnj/face.png" } },
    ]);
  });

  it("removes the portrait from the NPC", async () => {
    await edit();
    await click("Retirer");
    expect(image()).toBeNull();
    await click("Enregistrer");
    expect(api.writes).toHaveLength(1);
    expect(api.writes[0]?.body).not.toHaveProperty("portrait");
  });

  it("uploads a new NPC's portrait before creating it", async () => {
    api.serve(
      "POST /api/worlds/eldoria/npcs",
      { npc: GUARD, warnings: [] },
      201,
    );
    show(
      <NewNpcEditor
        {...frame}
        initial={newNpcDraft("eldoria")}
        fetchFn={api.fetch}
      />,
    );
    expect(screen.queryByRole("button", { name: "Retirer" })).toBeNull();
    await userEvent.type(
      screen.getByRole("textbox", { name: "Nom (français, obligatoire)" }),
      "Garde",
    );
    await choose();
    await click("Enregistrer");
    expect(api.writes).toMatchObject([
      { url: UPLOAD },
      { body: { portrait: "pnj/face.png" } },
    ]);
  });
});
