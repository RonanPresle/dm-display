import type { Talent, TalentRecord } from "@dm-display/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastContext } from "../hooks/useToast";
import { LanguageContext } from "../i18n/useCatalog";
import { fakeApi } from "../test/fakeApi";
import { ruleLookupOf } from "../test/ruleLookup";
import { NewTalentEditor } from "./NewTalentEditor";

const PARRY: TalentRecord = {
  id: "parry",
  tier: 3,
  activation: "active-incidental",
  ranked: true,
  source: "Core",
  name: { fr: "Parade", en: "Parry" },
  description: { fr: "Détourne.", en: "Deflects." },
  isCustom: false,
};
const COPY = {
  tier: 3,
  activation: "active-incidental",
  ranked: true,
  name: { fr: "Parade (maison)", en: "Parry (homebrew)" },
  description: { fr: "Détourne.", en: "Deflects." },
};

const onStale = vi.fn<() => void>();
let api: ReturnType<typeof fakeApi>;
const toast = vi.fn<(message: string) => void>();
const onSaved = vi.fn<(talent: Talent) => void>();
const onClose = vi.fn<() => void>();

beforeEach(() => {
  api = fakeApi();
  api.serve(
    "POST /api/talents",
    { talent: { ...COPY, id: "parade-maison" }, warnings: [] },
    201,
    { ETag: '"v1"' },
  );
  toast.mockClear();
  onSaved.mockClear();
  onClose.mockClear();
});

const open = (source: TalentRecord | null) =>
  render(
    <StrictMode>
      <LanguageContext value="fr">
        <ToastContext value={toast}>
          <NewTalentEditor
            ref={null}
            source={source}
            ruleLookup={ruleLookupOf({ talents: [PARRY] })}
            active
            onClose={onClose}
            onStale={onStale}
            onSaved={onSaved}
            fetchFn={api.fetch}
          />
        </ToastContext>
      </LanguageContext>
    </StrictMode>,
  );
const field = (name: string) => screen.getByRole("textbox", { name });
const nameFr = () => field("Nom en français (obligatoire)");
const click = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

describe("NewTalentEditor", () => {
  it("prefills a duplicate with the copy suffixes and no unsaved changes", async () => {
    open(PARRY);
    expect(
      screen.getByRole("dialog", { name: "Nouveau talent maison" }),
    ).toBeVisible();
    expect(nameFr()).toHaveValue("Parade (maison)");
    expect(field("Nom en anglais")).toHaveValue("Parry (homebrew)");
    expect(screen.getByRole("combobox", { name: "Rang" })).toHaveValue("3");
    expect(screen.getByRole("checkbox", { name: "Cumulable" })).toBeChecked();
    expect(field("Description en français")).toHaveValue("Détourne.");

    await click("Annuler");
    expect(onClose).toHaveBeenCalled();
  });

  it("leaves a missing name blank instead of naming it after the suffix", () => {
    open({ ...PARRY, name: "Parade" });
    expect(field("Nom en anglais")).toHaveValue("");
  });

  it("POSTs the copy without id or source, and reports the server's id", async () => {
    open(PARRY);
    await click("Enregistrer");

    expect(api.writes).toEqual([
      { url: "/api/talents", method: "POST", ifMatch: null, body: COPY },
    ]);
    expect(toast).toHaveBeenCalledWith(
      "Talent « Parade (maison) » enregistré.",
    );
    expect(onSaved.mock.lastCall?.[0].id).toBe("parade-maison");
  });

  it("asks for the French name of a new talent before sending", async () => {
    open(null);
    expect(nameFr()).toHaveValue("");
    await click("Enregistrer");

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Indiquez au moins le nom en français.",
    );
    expect(api.writes).toEqual([]);
  });

  it("keeps the draft and says why a create was refused", async () => {
    api.fail("POST /api/talents", "invalidBody", 400);
    open(PARRY);
    await click("Enregistrer");

    expect(screen.getByRole("alert")).toBeVisible();
    expect(nameFr()).toHaveValue("Parade (maison)");
    expect(onSaved).not.toHaveBeenCalled();
  });
});
