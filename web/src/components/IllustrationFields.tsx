import { ILLUSTRATION_CATEGORIES } from "@dm-display/shared";
import { translateError } from "../i18n/catalog";
import { useCatalog } from "../i18n/useCatalog";
import type { Refusal } from "../utils/apiResponse";
import { issuesOn } from "../utils/editorState";
import type { IllustrationDraft } from "../utils/illustrationDraft";
import { FieldError } from "./EditorPanel";
import { ImagePicker } from "./ImagePicker";
import { Input } from "./ui/Input";
import { Select } from "./ui/Select";

type IllustrationFieldsProps = {
  draft: IllustrationDraft;
  change: (part: Partial<IllustrationDraft>) => void;
  refusal: Refusal | null;
  /** The French title is blank and a save was asked. */
  nameMissing: boolean;
  /** The saved image; null for a new Illustration. */
  url: string | null;
  worlds: readonly string[];
  /** The saved entry's scope; null for a new Illustration. */
  saved: { world: string | null } | null;
};

/** The form of the Illustration editor (canvas "Modifier l'illustration"). */
export function IllustrationFields(p: IllustrationFieldsProps) {
  const { tx } = useCatalog();
  const t = tx.illustrationEditor;
  const { draft, change } = p;
  const titleErrors = p.nameMissing
    ? [t.titleRequired]
    : issuesOn(p.refusal, "title").map((i) =>
        translateError(tx, i.code, i.params),
      );
  return (
    <>
      <ImagePicker
        picked={draft.picked}
        url={p.url}
        onPick={(picked) => change({ picked })}
        label={t.image}
        drop={t.drop}
        replace={t.replace}
        hint={t.hint}
        shape="aspect-[3/2]"
        fit="object-contain"
      />
      <div className="grid grid-cols-2 gap-2.5">
        <Input
          label={t.titleFr}
          value={draft.titleFr}
          onChange={(titleFr) => change({ titleFr })}
          aria-invalid={titleErrors.length > 0}
        />
        <Input
          label={t.titleEn}
          value={draft.titleEn}
          onChange={(titleEn) => change({ titleEn })}
        />
      </div>
      {titleErrors.map((m) => (
        <FieldError key={m} message={m} />
      ))}
      <div className="grid grid-cols-2 gap-2.5">
        <Select
          label={t.category}
          value={draft.category}
          options={ILLUSTRATION_CATEGORIES.map((value) => ({
            value,
            label: tx.illustrations.category[value],
          }))}
          onChange={(value) => {
            const category = ILLUSTRATION_CATEGORIES.find((c) => c === value);
            if (category) change({ category });
          }}
        />
        <Select
          label={tx.shell.world}
          value={draft.world ?? ""}
          options={[
            { value: "", label: t.common },
            ...p.worlds.map((w) => ({ value: w, label: w })),
          ]}
          onChange={(world) => change({ world: world || null })}
        />
      </div>
      {p.saved && draft.world !== p.saved.world && (
        <p className="-mt-1.5 text-xs text-accent-800">
          {t.moved(draft.world ?? t.common)}
        </p>
      )}
      <p className="text-[11.5px] leading-normal text-neutral-700">{t.store}</p>
    </>
  );
}
