import type { Talent } from "@dm-display/shared";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastContext } from "../hooks/useToast";
import { NETWORK_ERRORS } from "../i18n/catalog";
import { LanguageContext } from "../i18n/useCatalog";
import { fakeApi } from "../test/fakeApi";
import { fakeExecCommand } from "../test/fakeExecCommand";
import { ruleLookupOf } from "../test/ruleLookup";
import type { UsageSources } from "../utils/usageSources";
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

const onStale = vi.fn<() => void>();
let api: ReturnType<typeof fakeApi>;
const toast = vi.fn<(message: string) => void>();
const onSaved = vi.fn<(talent: Talent) => void>();
const onDeleted = vi.fn<() => void>();
const LOADED = { isLoading: false, error: null };
const NO_USAGE: UsageSources = {
  lists: [LOADED],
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
  api.serve(URL, { talent: GRIT, warnings: [] }, 200, { ETag: '"v1"' });
  fakeExecCommand();
  toast.mockClear();
  onSaved.mockClear();
  onDeleted.mockClear();
});

const open = async (
  onClose = () => {},
  usage = NO_USAGE,
  fetchFn = api.fetch,
) => {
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
            onStale={onStale}
            onSaved={onSaved}
            onDeleted={onDeleted}
            usage={usage}
            fetchFn={fetchFn}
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
    expect(onSaved.mock.lastCall?.[0].id).toBe("grit");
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

    it("does not overwrite with a blank French name", async () => {
      await saveStale();
      await userEvent.clear(nameFr());
      await click("Écraser");
      expect(api.writes).toHaveLength(1);
      expect(nameFr()).toBeInvalid();
    });

    it("sends the draft over the current ETag on Overwrite", async () => {
      await saveStale();
      api.serve(`PUT ${URL}`, { talent: theirs, warnings: [] });
      await click("Écraser");

      expect(api.writes.at(-1)).toMatchObject({
        ifMatch: '"v2"',
        body: { name: { fr: "Aplomb" } },
      });
      expect(onSaved.mock.lastCall?.[0].id).toBe("grit");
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
    expect(onSaved.mock.lastCall?.[0].id).toBe("grit");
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

  describe("Delete", () => {
    const user = (id: string) => ({
      id,
      world: "eldoria",
      filename: `${id}.json`,
      name: id,
      skills: [],
      talents: [{ id: "grit" }],
      abilities: [],
      equipment: [],
      weapons: [],
    });
    /** `n` NPCs naming Grit, and `n` Worlds whose Scenario links it. */
    const usedBy = (n: number): UsageSources => {
      const worlds = ["eldoria", "frostholm"];
      worlds.forEach((world, i) => {
        const url = `/api/worlds/${world}/scenario`;
        const markdown = "Voir [[talents:grit]].";
        if (i < n) api.serve(url, { scenario: { markdown }, warnings: [] });
        else api.fail(url, "notFound", 404);
      });
      const npcs = ["ana", "bo"].slice(0, n).map(user);
      return { ...NO_USAGE, worlds, data: { ...NO_USAGE.data, npcs } };
    };
    const click = (name: string) =>
      userEvent.click(screen.getByRole("button", { name }));
    const confirmation = () => screen.findByRole("alertdialog");

    it.each([
      [0, "Supprimer ce talent ?"],
      [
        1,
        "Supprimer ce talent ? 1 PNJ l’utilise. 1 lien dans les textes ne mènera plus nulle part.",
      ],
      [
        2,
        "Supprimer ce talent ? 2 PNJ l’utilisent. 2 liens dans les textes ne mèneront plus nulle part.",
      ],
    ])("counts %i NPCs and links before asking", async (n, question) => {
      await open(undefined, usedBy(n));
      await click("Supprimer");

      expect(await confirmation()).toHaveAccessibleName(question);
      expect(await confirmation()).toHaveAccessibleDescription(
        "Cette action ne peut pas être annulée.",
      );
      expect(screen.getByRole("button", { name: "Garder" })).toHaveFocus();
      expect(api.writes).toEqual([]);
    });

    it("keeps the talent on Keep and on Escape's answer", async () => {
      await open();
      await click("Supprimer");
      await confirmation();
      await click("Garder");

      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(screen.getByRole("button", { name: "Supprimer" })).toHaveFocus();
      expect(api.writes).toEqual([]);
    });

    it("deletes the version it opened and says so", async () => {
      api.serve(`DELETE ${URL}`, null, 204);
      await open();
      await click("Supprimer");
      await confirmation();
      await click("Supprimer définitivement");

      expect(api.writes).toMatchObject([{ method: "DELETE", ifMatch: '"v1"' }]);
      expect(toast).toHaveBeenCalledWith("Talent « Cran » supprimé.");
      expect(onDeleted).toHaveBeenCalled();
    });

    it.each(["Enregistrer", "Fermer"])(
      "aborts the count once %s supersedes it",
      async (button) => {
        const url = "/api/worlds/eldoria/scenario";
        api.serve(`PUT ${URL}`, { talent: GRIT, warnings: [] });
        api.hold(url);
        const signals: AbortSignal[] = [];
        await open(
          undefined,
          { ...NO_USAGE, worlds: ["eldoria"] },
          (to, init) => {
            if (to === url && init.signal) signals.push(init.signal);
            return api.fetch(to, init);
          },
        );
        await click("Supprimer");
        expect(signals.map((s) => s.aborted)).toEqual([false]);

        await click(button);
        expect(signals.map((s) => s.aborted)).toEqual([true]);
      },
    );

    it.each([
      [
        "failed to load",
        {
          isLoading: false,
          error: { code: NETWORK_ERRORS.unreachable, params: {} },
        },
        "Serveur injoignable",
      ],
      [
        "is still loading",
        { isLoading: true, error: null },
        "Chargement des données…",
      ],
    ])("does not ask when a counted list %s", async (_, list, message) => {
      await open(undefined, { ...NO_USAGE, lists: [LOADED, list] });
      await click("Supprimer");

      expect(await screen.findByRole("alert")).toHaveTextContent(message);
      expect(screen.queryByRole("alertdialog")).toBeNull();
    });

    it("does not ask when a Scenario cannot be read", async () => {
      const usage = { ...NO_USAGE, worlds: ["eldoria"] };
      api.unreachable("/api/worlds/eldoria/scenario");
      await open(undefined, usage);
      await click("Supprimer");

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Serveur injoignable",
      );
      expect(screen.queryByRole("alertdialog")).toBeNull();
    });
  });
});
