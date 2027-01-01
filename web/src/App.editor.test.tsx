import type { TalentRecord } from "@dm-display/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { fakeApi } from "./test/fakeApi";

const talent = (id: string, name: string): TalentRecord => ({
  id,
  name,
  tier: 1,
  activation: "passive",
  ranked: false,
  source: "Table",
  description: "T",
  isCustom: true,
});
const talents = [talent("grit", "Cran"), talent("parry", "Parade")];

let api: ReturnType<typeof fakeApi>;
beforeEach(() => {
  api = fakeApi();
  api.serve("/api/talents", { talents, warnings: [] });
  for (const { isCustom: _, ...one } of talents)
    api.serve(`/api/talents/${one.id}`, { talent: one, warnings: [] }, 200, {
      ETag: '"v1"',
    });
  vi.stubGlobal("fetch", api.fetch);
});
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

const edit = (name: string) =>
  userEvent.click(screen.getByRole("button", { name: `Modifier ${name}` }));
const nameFr = () =>
  screen.getByRole("textbox", { name: "Nom en français (obligatoire)" });
const click = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));
const prompt = () =>
  screen.queryByRole("alertdialog", { name: "Abandonner les modifications ?" });

/** Opens `Cran`'s editor. By keyboard the cards behind it stay in reach. */
const openCran = async () => {
  render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  await userEvent.click(screen.getByRole("tab", { name: "Talents" }));
  await screen.findByRole("button", { name: "Modifier Cran" });
  await edit("Cran");
  await screen.findByDisplayValue("Cran");
};

/** The URLs the shell reads once it has answered `name`'s click. */
const readsAfter = async (name: string) => {
  api.calls.length = 0;
  await click(name);
  await vi.waitFor(() => expect(api.calls).toContain("/api/npcs"));
  return api.calls;
};

describe("the Pages behind a talent editor", () => {
  it("read again the NPCs, whose rank warnings follow the talent", async () => {
    await openCran();
    const saved = { talent: { ...talents[0], ranked: true }, warnings: [] };
    api.serve("PUT /api/talents/grit", saved, 200, { ETag: '"v2"' });
    await userEvent.click(screen.getByRole("checkbox", { name: "Cumulable" }));
    expect(await readsAfter("Enregistrer")).toContain("/api/talents");
  });

  it("read again after a refused save, the draft kept", async () => {
    await openCran();
    await userEvent.type(nameFr(), "!");
    api.fail("PUT /api/talents/grit", "notFound", 404);
    expect(await readsAfter("Enregistrer")).toContain("/api/talents");
    expect(nameFr()).toHaveValue("Cran!");
  });
});

describe("editing another talent while an editor is open", () => {
  it("opens it at once when nothing changed", async () => {
    await openCran();
    await edit("Parade");
    expect(await screen.findByDisplayValue("Parade")).toBeVisible();
    expect(prompt()).toBeNull();
  });

  it("asks before dropping a changed draft", async () => {
    await openCran();
    await userEvent.type(nameFr(), "!");
    await edit("Parade");
    await click("Continuer");
    expect(nameFr()).toHaveValue("Cran!");

    await edit("Parade");
    await click("Abandonner");
    expect(await screen.findByDisplayValue("Parade")).toBeVisible();
  });

  it("keeps a changed draft on Edit of its own card", async () => {
    await openCran();
    await userEvent.type(nameFr(), "!");
    await edit("Cran");
    expect(prompt()).toBeNull();
    expect(nameFr()).toHaveValue("Cran!");
  });

  it("stays on the talent being saved", async () => {
    await openCran();
    api.hold("/api/talents/grit");
    await click("Enregistrer");
    await edit("Parade");
    expect(prompt()).toBeNull();
    expect(nameFr()).toHaveValue("Cran");
  });
});
