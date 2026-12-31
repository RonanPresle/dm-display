import type { ValidationWarning } from "@dm-display/shared";
import { translateError, type Catalog } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import type { Refusal } from "../utils/apiResponse";
import { entryIssues } from "../utils/editorState";
import type { PickerReference } from "../utils/referencePicker";
import { FieldError } from "./EditorPanel";
import { MarkdownField } from "./MarkdownField";
import { Input } from "./ui/Input";

const issueTexts = (tx: Catalog, issues: readonly ValidationWarning[]) =>
  issues.map(({ code, params }) => translateError(tx, code, params));

const errors = (messages: string[]) =>
  messages.map((m) => <FieldError key={m} message={m} />);

type NameFieldsProps = {
  draft: { nameFr: string; nameEn: string };
  change: (part: { nameFr?: string; nameEn?: string }) => void;
  refusal: Refusal | null;
  /** The French name is blank and a save was asked. */
  nameMissing: boolean;
};

/** An entry's name in both Languages, side by side. */
export function NameFields(p: NameFieldsProps) {
  const { tx } = useCatalog();
  const t = tx.talentEditor;
  const nameErrors = p.nameMissing
    ? [t.nameRequired]
    : issueTexts(tx, entryIssues(p.refusal).name);
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5">
        <Input
          label={t.nameFr}
          value={p.draft.nameFr}
          onChange={(nameFr) => p.change({ nameFr })}
          aria-invalid={nameErrors.length > 0}
        />
        <Input
          label={t.nameEn}
          value={p.draft.nameEn}
          onChange={(nameEn) => p.change({ nameEn })}
        />
      </div>
      {errors(nameErrors)}
    </>
  );
}

type DescriptionFieldsProps = {
  draft: { descriptionFr: string; descriptionEn: string };
  change: (part: { descriptionFr?: string; descriptionEn?: string }) => void;
  refusal: Refusal | null;
  /** What each field's picker offers, in its Language. */
  references: { fr: PickerReference[]; en: PickerReference[] };
};

/** An entry's description in both Languages. */
export function DescriptionFields(p: DescriptionFieldsProps) {
  const { tx } = useCatalog();
  const t = tx.talentEditor;
  return (
    <>
      <MarkdownField
        profile="inline"
        label={t.descriptionFr}
        lang="fr"
        value={p.draft.descriptionFr}
        onChange={(descriptionFr) => p.change({ descriptionFr })}
        references={p.references.fr}
      />
      <MarkdownField
        profile="inline"
        label={t.descriptionEn}
        lang="en"
        value={p.draft.descriptionEn}
        onChange={(descriptionEn) => p.change({ descriptionEn })}
        references={p.references.en}
      />
      {errors(issueTexts(tx, entryIssues(p.refusal).description))}
    </>
  );
}
