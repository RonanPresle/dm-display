import type { Talent } from "@dm-display/shared";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastContext } from "../hooks/useToast";
import { LanguageContext } from "../i18n/useCatalog";
import { fakeApi } from "../test/fakeApi";
import { fakeExecCommand } from "../test/fakeExecCommand";
import { ruleLookupOf } from "../test/ruleLookup";
import { TalentEditor } from "./TalentEditor";

const URL = "/api/talents/grit";
const DESCRIPTION = "Tient bon face à [[talents:parry|la parade]].";
const GRIT: Talent = {
  id: "grit",
  tier: 1,
  activation: "passive",
  ranked: false,
  source: "Table",
  name: { fr: "Cran", en: "Grit" },
  description: DESCRIPTION,
};
const PARRY = { ...GRIT, id: "parry", name: "Parade", isCustom: false };
const lookup = ruleLookupOf({
  talents: [{ ...GRIT, isCustom: true }, PARRY],
});

let api: ReturnType<typeof fakeApi>;
const toast = vi.fn<(message: string) => void>();
const onSaved = vi.fn<(id: string) => void>();

beforeEach(() => {
  api = fakeApi();
  api.serve(URL, { talent: GRIT, warnings: [] }, 200, { ETag: '"v1"' });
  fakeExecCommand();
  toast.mockClear();
  onSaved.mockClear();
});

const open = async (onClose = () => {}) => {
  const view = render(
    <StrictMode>
      <LanguageContext value="fr">
        <ToastContext value={toast}>
          <TalentEditor
            ref={null}
            id="grit"
            ruleLookup={lookup}
            active
            onClose={onClose}
            onSaved={onSaved}
            fetchFn={api.fetch}
          />
        </ToastContext>
      </LanguageContext>
    </StrictMode>,
  );
  await screen.findByDisplayValue("Cran");
  return view;
};
const field = (name: string) => screen.getByRole("textbox", { name });
const nameFr = () => field("Nom en français (obligatoire)");
const save = () =>
  userEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
const preview = () => within(screen.getByRole("region", { name: "Aperçu" }));

describe("TalentEditor", () => {
  it("previews the draft as it is typed, broken References marked", async () => {
    await open();
    expect(screen.getByRole("combobox", { name: "Rang" })).toHaveValue("1");
    expect(field("Description en anglais")).toHaveValue("");

    await userEvent.clear(nameFr());
    await userEvent.type(nameFr(), "Aplomb");
    fireEvent.change(field("Description en français"), {
      target: { value: `${DESCRIPTION} [[states:x]]` },
    });

    expect(preview().getByRole("heading")).toHaveTextContent("Aplomb");
    expect(preview().getByText("x")).toHaveAttribute("title", "Introuvable");
    expect(preview().getByRole("button", { name: "la parade" })).toBeVisible();
  });

  it("saves over the version it opened and confirms with its warnings", async () => {
    api.serve(`PUT ${URL}`, {
      talent: { ...GRIT, name: "Aplomb" },
      warnings: [
        {
          path: "common/talents.json",
          code: "unknownTalent",
          params: { ref: "talents:x" },
        },
      ],
    });
    await open();
    await userEvent.clear(nameFr());
    await userEvent.type(nameFr(), "Aplomb");
    await save();

    expect(api.writes).toEqual([
      {
        url: URL,
        method: "PUT",
        ifMatch: '"v1"',
        body: {
          ...GRIT,
          name: { fr: "Aplomb", en: "Grit" },
          description: { fr: GRIT.description, en: "" },
        },
      },
    ]);
    expect(toast).toHaveBeenCalledWith(
      expect.stringMatching(/^Talent « Aplomb » enregistré\. · .*talents:x/),
    );
    expect(onSaved).toHaveBeenCalledWith("grit");
  });

  it("shows a refused field's reason and keeps the draft", async () => {
    const issue = {
      path: "/description",
      code: "invalidField",
      params: { field: "description" },
    };
    const error = { code: "invalidBody", params: {} };
    api.serve(`PUT ${URL}`, { error, issues: [issue] }, 400);
    await open();
    await userEvent.clear(field("Description en français"));
    await save();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Champ « description » invalide",
    );
    expect(field("Description en français")).toHaveValue("");
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("says why when the refusal names no field", async () => {
    api.fail(`PUT ${URL}`, "preconditionFailed", 412);
    await open();
    await save();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Les données ont changé depuis leur lecture",
    );
  });

  describe("when the file changed since the editor opened", () => {
    const theirs = { ...GRIT, name: "Ténacité" };
    const prompt = () =>
      screen.getByRole("alertdialog", {
        name: "Le fichier a changé depuis l’ouverture de l’éditeur.",
      });
    const click = (name: string) =>
      userEvent.click(within(prompt()).getByRole("button", { name }));

    const saveStale = async () => {
      api.serve(
        `PUT ${URL}`,
        { error: { code: "preconditionFailed", params: {} } },
        412,
        { ETag: '"v2"' },
      );
      await open();
      await userEvent.clear(nameFr());
      await userEvent.type(nameFr(), "Aplomb");
      await save();
    };

    it("asks instead of showing an error, Cancel focused", async () => {
      await saveStale();
      expect(prompt()).toHaveAccessibleDescription(
        "Recharger affiche la version du fichier et abandonne la vôtre. Écraser enregistre la vôtre à sa place.",
      );
      expect(
        within(prompt()).getByRole("button", { name: "Annuler" }),
      ).toHaveFocus();
      expect(screen.queryByRole("alert")).toBeNull();
      expect(screen.queryByRole("button", { name: "Enregistrer" })).toBeNull();
    });

    it("keeps the draft on Cancel, and asks again on the next save", async () => {
      await saveStale();
      await click("Annuler");

      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(nameFr()).toHaveValue("Aplomb");
      expect(screen.getByRole("dialog")).toHaveFocus();
      await save();
      expect(prompt()).toBeVisible();
      expect(api.writes.map((w) => w.ifMatch)).toEqual(['"v1"', '"v1"']);
    });

    it("shows the file's version on Reload and saves over it", async () => {
      await saveStale();
      api.serve(URL, { talent: theirs, warnings: [] }, 200, { ETag: '"v2"' });
      await click("Recharger");

      expect(await screen.findByDisplayValue("Ténacité")).toBeVisible();
      expect(screen.queryByRole("alertdialog")).toBeNull();
      await save();
      expect(api.writes.at(-1)?.ifMatch).toBe('"v2"');
    });

    it("sends the draft over the current ETag on Overwrite", async () => {
      await saveStale();
      api.serve(`PUT ${URL}`, { talent: theirs, warnings: [] });
      await click("Écraser");

      expect(api.writes.at(-1)).toMatchObject({
        ifMatch: '"v2"',
        body: { name: { fr: "Aplomb" } },
      });
      expect(onSaved).toHaveBeenCalledWith("grit");
    });
  });

  it("is frozen while a save runs, so nothing typed or closed is lost", async () => {
    api.serve(`PUT ${URL}`, { talent: GRIT, warnings: [] });
    const onClose = vi.fn<() => void>();
    await open(onClose);
    await userEvent.type(nameFr(), "!");
    const answer = api.hold(URL);
    await save();

    await userEvent.type(nameFr(), "?");
    expect(nameFr()).toHaveValue("Cran!");
    expect(field("Description en français")).toBeDisabled();
    for (const name of ["Fermer", "Annuler", "Enregistrer"])
      expect(screen.getByRole("button", { name })).toBeDisabled();
    await userEvent.click(screen.getByRole("dialog"));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(onClose).not.toHaveBeenCalled();

    await act(async () => answer());
    expect(onSaved).toHaveBeenCalledWith("grit");
  });

  it("asks before closing only once the draft has changed", async () => {
    await open();
    await userEvent.type(nameFr(), "!");
    await userEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(
      screen.getByRole("alertdialog", {
        name: "Abandonner les modifications ?",
      }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Continuer" })).toHaveFocus();
  });

  it("asks for the French name before sending anything", async () => {
    await open();
    await userEvent.clear(nameFr());
    await save();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Indiquez au moins le nom en français.",
    );
    expect(api.writes).toEqual([]);
  });
});
