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
import { NewRuleEditor, RuleEditor } from "./RuleEditor";

const STEALTH: SkillEntry = {
  id: "stealth",
  name: { fr: "Discrétion", en: "Stealth" },
  characteristic: "agility",
  source: "core",
};

let api: ReturnType<typeof fakeApi>;
const toast = vi.fn<(message: string) => void>();
const onSaved = vi.fn<(kind: RuleKind, id: string) => void>();
const onClose = vi.fn<() => void>();

beforeEach(() => {
  api = fakeApi();
  vi.clearAllMocks();
});

const frame = () => ({
  ref: null,
  ruleLookup: ruleLookupOf({ skills: [STEALTH] }),
  onClose,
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
    inShell(<RuleEditor {...frame()} kind="qualities" id="sharp" />);
    expect(
      await screen.findByRole("dialog", {
        name: "Modifier la qualité maison",
      }),
    ).toBeInTheDocument();
    expect(await screen.findByTitle("Introuvable")).toHaveTextContent("absent");
    expect(nameFr()).toHaveValue("Aigu");
  });
});
