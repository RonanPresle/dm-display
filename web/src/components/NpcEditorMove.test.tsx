import { npcSchema } from "@dm-display/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastContext } from "../hooks/useToast";
import { LanguageContext } from "../i18n/useCatalog";
import { fakeApi } from "../test/fakeApi";
import { ruleLookupOf } from "../test/ruleLookup";
import { NpcEditor } from "./NpcEditor";

const SOURCE = "/api/worlds/eldoria/npcs/guard";
const SCENARIO = "/api/worlds/eldoria/scenario";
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
const NO_DATA = {
  npcs: [],
  combatants: [],
  talents: [],
  states: [],
  qualities: [],
  skills: [],
};
const onSaved = vi.fn<(id: string) => void>();
const onMoved = vi.fn<(from: string, to: string) => void>();

const onStale = vi.fn<() => void>();
let api: ReturnType<typeof fakeApi>;
const cite = (times: number) =>
  api.serve(SCENARIO, {
    scenario: { markdown: "[[npcs:guard]] ".repeat(times) },
    warnings: [],
  });

beforeEach(() => {
  api = fakeApi();
  api.serve(SOURCE, { npc: GUARD, warnings: [] }, 200, { ETag: '"v1"' });
  cite(2);
  onSaved.mockClear();
  onMoved.mockClear();
  onStale.mockClear();
});

const edit = async () => {
  render(
    <StrictMode>
      <LanguageContext value="fr">
        <ToastContext value={() => {}}>
          <NpcEditor
            ref={null}
            ruleLookup={ruleLookupOf({})}
            worlds={["eldoria", "frostholm"]}
            active
            onClose={() => {}}
            onStale={onStale}
            onSaved={onSaved}
            onMoved={onMoved}
            onDeleted={() => {}}
            usage={{ lists: [], worlds: [], data: NO_DATA }}
            id="eldoria/guard"
            fetchFn={api.fetch}
          />
        </ToastContext>
      </LanguageContext>
    </StrictMode>,
  );
  await screen.findByRole("img", { name: "Portrait" });
};
const pick = (world: string) =>
  userEvent.selectOptions(
    screen.getByRole("combobox", { name: "Monde" }),
    world,
  );
const note = () => screen.queryByText(/Le PNJ ira/);
const MOVE = "Le PNJ ira dans frostholm.";

describe("moving an NPC in its editor", () => {
  it.each([
    [0, MOVE],
    [
      1,
      `${MOVE} Le scénario de eldoria y renvoie 1 fois ; ce lien ne mènera plus nulle part.`,
    ],
    [
      2,
      `${MOVE} Le scénario de eldoria y renvoie 2 fois ; ces liens ne mèneront plus nulle part.`,
    ],
  ])("says what a move breaks, cited %i times", async (times, text) => {
    cite(times);
    await edit();
    expect(note()).toBeNull();

    await pick("frostholm");

    await vi.waitFor(() => expect(api.calls).toContain(SCENARIO));
    await vi.waitFor(() => expect(note()?.textContent).toBe(text));
  });

  it("drops the note back in the NPC's own World", async () => {
    await edit();
    await pick("frostholm");
    await pick("eldoria");
    expect(note()).toBeNull();
  });

  it("says why the citations could not be counted", async () => {
    api.fail(SCENARIO, "internal", 500);
    await edit();

    await pick("frostholm");

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(note()?.textContent).toBe(MOVE);
  });

  it("keeps showing the portrait of the World it is saved in", async () => {
    await edit();
    await pick("frostholm");
    expect(screen.getByRole("img", { name: "Portrait" })).toHaveAttribute(
      "src",
      "/api/worlds/eldoria/images/pnj/guard.png",
    );
    expect(screen.getByText(/^Fichier/)).toHaveTextContent(
      "worlds/frostholm/npcs/garde.json",
    );
  });

  it("previews the file a moved NPC takes, from the name typed", async () => {
    await edit();
    await pick("frostholm");
    const name = screen.getByRole("textbox", {
      name: "Nom (français, obligatoire)",
    });
    const file = () => screen.getByText(/^Fichier/).textContent;

    await userEvent.clear(name);
    expect(file()).toBe("Fichier : worlds/frostholm/npcs/….json");

    await userEvent.type(name, "Œil d'Éclair");
    expect(file()).toBe("Fichier : worlds/frostholm/npcs/oeil-d-eclair.json");
  });

  const serveCopy = () => {
    api.serve("/api/worlds/eldoria/images/pnj/guard.png", "png");
    api.serve(
      "POST /api/worlds/frostholm/images/pnj?name=guard.png",
      { path: "pnj/guard.png" },
      201,
    );
    api.serve(
      "POST /api/worlds/frostholm/npcs",
      { npc: GUARD, warnings: [] },
      201,
      { Location: "/api/worlds/frostholm/npcs/garde", ETag: '"c1"' },
    );
  };

  it("says the lists are stale when the move stops halfway", async () => {
    serveCopy();
    api.fail(`DELETE ${SOURCE}`, "internalError", 500);
    await edit();
    await pick("frostholm");

    await userEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await vi.waitFor(() => expect(onStale).toHaveBeenCalledOnce());
    expect(onMoved).not.toHaveBeenCalled();
  });

  it("saves as a move, telling both ids", async () => {
    serveCopy();
    api.serve(`DELETE ${SOURCE}`, null, 204);
    await edit();
    await pick("frostholm");

    await userEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await vi.waitFor(() =>
      expect(onMoved).toHaveBeenCalledWith("eldoria/guard", "frostholm/garde"),
    );
    expect(onSaved).not.toHaveBeenCalled();
  });
});
