import { npcSchema, type NpcRecord } from "@dm-display/shared";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastContext } from "../hooks/useToast";
import { fakeApi } from "../test/fakeApi";
import { createFakeTimers } from "../test/fakeTimers";
import type { Illustration } from "../utils/illustrationScope";
import { EMPTY_RULE_LOOKUP } from "../utils/ruleLookup";
import { ScenarioView } from "./ScenarioView";

const URL = "/api/worlds/eldoria/scenario";
const SAVED = "# Siege\n\nHold the gate.\n";

const guard: NpcRecord = {
  ...npcSchema.parse({
    name: { fr: "Garde", en: "Guard" },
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
    defense: { melee: 0, ranged: 0 },
  }),
  id: "eldoria/city-guard",
  world: "eldoria",
  filename: "city-guard.json",
};

const art = (
  id: string,
  title: string,
  world: string | null,
): Illustration => ({
  id,
  world,
  url: `/${id}.png`,
  title,
  category: "map",
});

const ART = [
  art("plan", "Plan", "eldoria"),
  art("crest", "Blason", null),
  art("fjord", "Fjord", "frostholm"),
];

const toast = vi.fn<(message: string) => void>();
const onSaved = vi.fn<(world: string, data: unknown) => void>();

function setup(markdown = SAVED) {
  const api = fakeApi();
  api.serve(URL, { scenario: { markdown }, warnings: [] }, 200, {
    ETag: '"v1"',
  });
  const view = (saved: string) => (
    <ToastContext value={toast}>
      <ScenarioView
        world="eldoria"
        state={{ kind: "ok", markdown: saved, warnings: [] }}
        ruleLookup={EMPTY_RULE_LOOKUP}
        npcs={[guard]}
        illustrations={ART}
        onPortraitClick={() => {}}
        onAddToCombat={() => {}}
        timers={createFakeTimers()}
        active
        onSaved={onSaved}
        fetchFn={api.fetch}
      />
    </ToastContext>
  );
  const { rerender } = render(view(markdown));
  return {
    api,
    user: userEvent.setup(),
    /** The Page reloaded the Scenario after a save. */
    reloaded: (saved: string) => rerender(view(saved)),
  };
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const text = () =>
  screen.findByRole("textbox", { name: "Texte du scénario (Markdown)" });

async function edit(markdown?: string) {
  const page = setup(markdown);
  await page.user.click(button("Modifier le scénario"));
  return { ...page, area: await text() };
}

describe("Scenario editor", () => {
  beforeEach(() => {
    localStorage.clear();
    toast.mockClear();
    onSaved.mockClear();
  });

  it("marks unsaved changes, and none once they are undone", async () => {
    const { user, area } = await edit();
    expect(screen.queryByText("Non enregistré")).toBeNull();
    await user.type(area, "x");
    expect(screen.getByText("Non enregistré")).toBeVisible();
    await user.type(area, "{Backspace}");
    expect(screen.queryByText("Non enregistré")).toBeNull();
  });

  it("offers the World's NPCs and the Illustrations of it and of Common", async () => {
    const { user } = await edit();
    await user.click(button("Référence"));
    const picker = screen.getByRole("dialog", { name: "Référence" });
    expect(
      within(picker).getByRole("option", { name: /^Garde/ }),
    ).toBeVisible();
    expect(within(picker).getByRole("option", { name: /^Plan/ })).toBeVisible();
    expect(
      within(picker).getByRole("option", { name: /^Blason/ }),
    ).toBeVisible();
    expect(within(picker).queryByText("Fjord")).toBeNull();
  });

  it("shows the draft as it is typed, its broken References marked", async () => {
    const { user, area } = await edit();
    await user.clear(area);
    // Pasted: typing `[[` would open the picker.
    await user.click(area);
    await user.paste("## Night\n\n[[npcs:ghost]]");
    expect(screen.getByRole("heading", { name: "Night" })).toBeVisible();
    expect(screen.getByTitle("Introuvable")).toHaveTextContent("ghost");
    expect(screen.getByText("1 référence introuvable")).toBeVisible();
  });

  it("does not count another World's Illustration as not found", async () => {
    await edit("See [[illustrations:fjord]].\n");
    expect(screen.queryByText(/introuvable/)).toBeNull();
    expect(screen.queryByTitle("Introuvable")).toBeNull();
  });

  it("hides the References column, which then follows the saved text", async () => {
    const cited = "[[npcs:city-guard]]\n";
    const { api, user, reloaded } = setup(cited);
    const column = () => screen.queryByRole("region", { name: "Références" });
    expect(column()).not.toBeNull();
    await user.click(button("Modifier le scénario"));
    const area = await text();
    expect(column()).toBeNull();
    api.serve(`PUT ${URL}`, {
      scenario: { markdown: SAVED },
      warnings: [],
    });
    await user.clear(area);
    await user.type(area, "gone");
    await user.click(button("Enregistrer"));
    expect(api.writes).toEqual([
      {
        url: URL,
        method: "PUT",
        body: { markdown: "gone" },
        ifMatch: '"v1"',
      },
    ]);
    expect(onSaved).toHaveBeenCalledWith("eldoria", {
      scenario: { markdown: SAVED },
      warnings: [],
    });
    expect(toast).toHaveBeenCalledWith("Scénario de eldoria enregistré.");
    reloaded(SAVED);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(column()).toBeNull();
  });

  it("leaves the References preference alone when toggled while editing", async () => {
    const { user } = setup("[[npcs:city-guard]]\n");
    await user.click(button("Modifier le scénario"));
    await text();
    await user.click(button("Références"));
    await user.click(button("Annuler"));
    expect(screen.getByRole("region", { name: "Références" })).toBeVisible();
  });

  it("asks before Cancel drops changes", async () => {
    const { user, area } = await edit();
    await user.type(area, "x");
    await user.click(button("Annuler"));
    expect(screen.getByText("Abandonner les modifications ?")).toBeVisible();
    await user.click(button("Continuer"));
    expect(area).toHaveFocus();
    await user.click(button("Annuler"));
    await user.click(button("Abandonner"));
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getByText("Hold the gate.")).toBeVisible();
  });

  it("saves on Ctrl+S, and asks what to do when the file changed", async () => {
    const { api, user, area } = await edit();
    api.serve(
      `PUT ${URL}`,
      { error: { code: "preconditionFailed", params: {} } },
      412,
      { ETag: '"v2"' },
    );
    await user.type(area, "x");
    await user.keyboard("{Control>}s{/Control}");
    await user.click(await screen.findByRole("button", { name: "Écraser" }));
    expect(api.writes.map((w) => w.ifMatch)).toEqual(['"v1"', '"v2"']);
  });
});

/** A World without a Scenario, its Page as the shell shows it. */
function setupAbsent() {
  const api = fakeApi();
  api.fail(URL, "notFound", 404);
  render(
    <ToastContext value={toast}>
      <ScenarioView
        world="eldoria"
        state={{ kind: "absent" }}
        ruleLookup={EMPTY_RULE_LOOKUP}
        npcs={[]}
        illustrations={[]}
        onPortraitClick={() => {}}
        onAddToCombat={() => {}}
        timers={createFakeTimers()}
        active
        onSaved={onSaved}
        fetchFn={api.fetch}
      />
    </ToastContext>,
    { wrapper: StrictMode },
  );
  return { api, user: userEvent.setup() };
}

describe("Scenario creation", () => {
  beforeEach(() => {
    localStorage.clear();
    onSaved.mockClear();
  });

  it("starts from the template, unsaved, and creates the file", async () => {
    const { api, user } = setupAbsent();
    api.serve(
      `PUT ${URL}`,
      { scenario: { markdown: SAVED }, warnings: [] },
      201,
    );
    await user.click(button("Partir du modèle"));
    const area = await text();
    expect(area).toHaveDisplayValue(/^# Titre du scénario\n/);
    expect(screen.getByText("Non enregistré")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Page blanche" })).toBeNull();
    await user.click(button("Enregistrer"));
    expect(api.writes).toMatchObject([
      { url: URL, method: "PUT", ifNoneMatch: "*" },
    ]);
    expect(onSaved).toHaveBeenCalled();
  });

  it("opens anew after a Cancel, under StrictMode", async () => {
    const { user } = setupAbsent();
    await user.click(button("Partir du modèle"));
    await text();
    await user.click(button("Annuler"));
    await user.click(button("Abandonner"));
    await user.click(button("Page blanche"));
    expect(await text()).toHaveValue("");
    expect(screen.queryByText("Non enregistré")).toBeNull();
  });

  it("starts from a blank page, with nothing to discard", async () => {
    const { user } = setupAbsent();
    await user.click(button("Page blanche"));
    expect(await text()).toHaveValue("");
    expect(screen.queryByText("Non enregistré")).toBeNull();
    await user.click(button("Annuler"));
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("opens a file written meanwhile instead of the template", async () => {
    const { api, user } = setupAbsent();
    api.serve(URL, { scenario: { markdown: SAVED }, warnings: [] }, 200, {
      ETag: '"v1"',
    });
    await user.click(button("Partir du modèle"));
    expect(await text()).toHaveValue(SAVED);
    expect(screen.queryByText("Non enregistré")).toBeNull();
  });
});
