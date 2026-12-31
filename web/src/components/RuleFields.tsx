import { characteristicSchema, pickText } from "@dm-display/shared";
import { useMemo } from "react";
import type { RuleKind } from "../api/client";
import { useCatalog } from "../i18n/useCatalog";
import type { Refusal } from "../utils/apiResponse";
import { ruleReferences } from "../utils/pickerReferences";
import type { RuleDraft } from "../utils/ruleDraft";
import type { RuleLookup } from "../utils/ruleLookup";
import { DescriptionFields, NameFields } from "./FreeTextFields";
import { MarkdownReader } from "./MarkdownReader";
import { useRuleReferences } from "./RuleReference";
import { Select } from "./ui/Select";
import { Tag } from "./ui/Tag";

/** The file each kind of Custom Rule is written to, under DATA_DIR. */
const FILES: Record<RuleKind, string> = {
  states: "common/rules/states.json",
  qualities: "common/rules/qualities.json",
  skills: "common/skills.json",
};

type RuleFieldsProps = {
  kind: RuleKind;
  /** The Rule edited, which its own picker does not offer; null for a new one. */
  id: string | null;
  draft: RuleDraft;
  change: (part: Partial<RuleDraft>) => void;
  refusal: Refusal | null;
  /** The French name is blank and a save was asked. */
  nameMissing: boolean;
  ruleLookup: RuleLookup;
};

/** The form of the Rule editor (canvas Rule editor). */
export function RuleFields(p: RuleFieldsProps) {
  const { tx } = useCatalog();
  const { draft, change } = p;
  const { sources } = p.ruleLookup;
  const references = useMemo(() => {
    const offered = {
      ...sources,
      [p.kind]: sources[p.kind].filter((other) => other.id !== p.id),
    };
    return {
      fr: ruleReferences(offered, "fr"),
      en: ruleReferences(offered, "en"),
    };
  }, [sources, p.kind, p.id]);

  return (
    <>
      <NameFields
        draft={draft}
        change={change}
        refusal={p.refusal}
        nameMissing={p.nameMissing}
      />
      {p.kind === "skills" && (
        <div className="max-w-[260px]">
          <Select
            label={tx.ruleEditor.characteristic}
            value={draft.characteristic}
            options={characteristicSchema.options.map((c) => ({
              value: c,
              label: tx.npcSheet.characteristicNames[c],
            }))}
            onChange={(value) => {
              const characteristic = characteristicSchema.safeParse(value).data;
              if (characteristic) change({ characteristic });
            }}
          />
        </div>
      )}
      <DescriptionFields
        draft={draft}
        change={change}
        refusal={p.refusal}
        references={references}
      />
      <p className="text-xs leading-normal text-neutral-700">
        {tx.talentEditor.syntax}
      </p>
    </>
  );
}

/** How the draft will read in the Rules drawer, then the file it goes to. */
export function RulePreview({
  kind,
  draft,
  ruleLookup,
}: {
  kind: RuleKind;
  draft: RuleDraft;
  ruleLookup: RuleLookup;
}) {
  const { tx, language } = useCatalog();
  const renderReference = useRuleReferences(ruleLookup);
  const picked = (fr: string, en: string) =>
    pickText(
      { fr: fr.trim() || undefined, en: en.trim() || undefined },
      language,
    );
  const name = picked(draft.nameFr, draft.nameEn);
  const description = picked(draft.descriptionFr, draft.descriptionEn);
  return (
    <>
      <section
        aria-label={tx.talentEditor.preview}
        className="flex flex-col gap-1.5 rounded-md border border-dashed border-divider px-3 py-2.5"
      >
        <div
          aria-hidden="true"
          className="text-[10px] tracking-[0.1em] text-accent-700 uppercase"
        >
          {tx.talentEditor.preview}
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-heading text-[18px] font-semibold">
            {name.text || "—"}
          </h3>
          <span className="flex gap-1.5">
            <Tag variant="outline">{tx.custom}</Tag>
            <Tag variant="accent">{tx.rules.tag[kind]}</Tag>
          </span>
        </div>
        {kind === "skills" && (
          <span className="self-start">
            <Tag variant="neutral" compact>
              {tx.npcSheet.characteristicNames[draft.characteristic]}
            </Tag>
          </span>
        )}
        <MarkdownReader
          content={description.text}
          lang={description.lang}
          className="text-[13px] leading-normal"
          renderReference={renderReference}
          markUnresolved
        />
      </section>
      <span className="font-mono text-[11.5px] text-neutral-700">
        {FILES[kind]}
      </span>
    </>
  );
}
