import { talentActivationSchema } from "@dm-display/shared";
import { useMemo } from "react";
import { useCatalog } from "../i18n/useCatalog";
import type { Refusal } from "../utils/apiResponse";
import { ruleReferences } from "../utils/pickerReferences";
import type { RuleLookup } from "../utils/ruleLookup";
import type { TalentDraft } from "../utils/talentDraft";
import { DescriptionFields, NameFields } from "./FreeTextFields";
import { Select } from "./ui/Select";

type TalentFieldsProps = {
  /** The talent edited, which its own picker does not offer; null for a new one. */
  id: string | null;
  draft: TalentDraft;
  change: (part: Partial<TalentDraft>) => void;
  refusal: Refusal | null;
  /** The French name is blank and a save was asked. */
  nameMissing: boolean;
  ruleLookup: RuleLookup;
};

const TIERS = [1, 2, 3, 4, 5].map((n) => ({ value: `${n}`, label: `${n}` }));

/** The form of the talent editor (canvas "Modifier le talent maison"). */
export function TalentFields(p: TalentFieldsProps) {
  const { tx } = useCatalog();
  const t = tx.talentEditor;
  const { draft, change } = p;
  const { sources } = p.ruleLookup;
  const references = useMemo(() => {
    const others = sources.talents.filter((other) => other.id !== p.id);
    const offered = { ...sources, talents: others };
    return {
      fr: ruleReferences(offered, "fr"),
      en: ruleReferences(offered, "en"),
    };
  }, [sources, p.id]);
  return (
    <>
      <NameFields
        draft={draft}
        change={change}
        refusal={p.refusal}
        nameMissing={p.nameMissing}
      />
      <div className="grid grid-cols-[96px_minmax(0,1fr)_auto] items-end gap-2.5">
        <Select
          label={tx.talents.tier}
          value={`${draft.tier}`}
          options={TIERS}
          onChange={(tier) => change({ tier: Number(tier) })}
        />
        <Select
          label={tx.talents.activation}
          value={draft.activation}
          options={talentActivationSchema.options.map((a) => ({
            value: a,
            label: tx.activations[a],
          }))}
          onChange={(value) => {
            const activation = talentActivationSchema.safeParse(value).data;
            if (activation) change({ activation });
          }}
        />
        <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm whitespace-nowrap">
          <input
            type="checkbox"
            checked={draft.ranked}
            onChange={(e) => change({ ranked: e.target.checked })}
            className="size-4 accent-accent"
          />
          {tx.talents.ranked}
        </label>
      </div>
      <DescriptionFields
        draft={draft}
        change={change}
        refusal={p.refusal}
        references={references}
      />
      <p className="text-xs leading-normal text-neutral-700">{t.syntax}</p>
    </>
  );
}
