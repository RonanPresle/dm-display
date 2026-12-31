/** The NPC's abilities, equipment and GM notes. */
import { useCatalog } from "../i18n/useCatalog";
import type { NpcDraft } from "../utils/npcDraft";
import type { PickerReference } from "../utils/referencePicker";
import { editedRows, newKey } from "../utils/rows";
import { MarkdownField } from "./MarkdownField";
import { NpcSection } from "./NpcFields";
import { NpcNamePair } from "./NpcNamePair";
import { Button } from "./ui/Button";

type ExtraProps = {
  draft: NpcDraft;
  change: (part: Partial<NpcDraft>) => void;
};

export type References = { fr: PickerReference[]; en: PickerReference[] };

type BilingualProps = {
  labels: [string, string];
  values: [string, string];
  change: (language: "fr" | "en", value: string) => void;
  references: References;
};

/** A rich text in both Languages, side by side when there is room. */
function BilingualText(p: BilingualProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-2.5">
      {(["fr", "en"] as const).map((lang, i) => (
        <MarkdownField
          key={lang}
          profile="inline"
          label={p.labels[i] ?? ""}
          lang={lang}
          value={p.values[i] ?? ""}
          onChange={(value) => p.change(lang, value)}
          references={p.references[lang]}
        />
      ))}
    </div>
  );
}

export function Abilities(p: ExtraProps & { references: References }) {
  const { tx } = useCatalog();
  const t = tx.npcEditor;
  const { abilities } = p.draft;
  const add = () => {
    const blank = { nameFr: "", nameEn: "", textFr: "", textEn: "" };
    p.change({
      abilities: [...abilities, { key: newKey(abilities), ...blank }],
    });
  };
  return (
    <NpcSection
      title={tx.npcSheet.abilities}
      action={
        <Button variant="secondary" onClick={add}>
          {t.addAbility}
        </Button>
      }
    >
      {abilities.map((row) => {
        const set = (part: Partial<typeof row> | null) =>
          p.change({ abilities: editedRows(abilities, row.key, part) });
        return (
          <div
            key={row.key}
            className="flex flex-col gap-1.5 rounded-md border border-divider px-2.5 py-2"
          >
            <NpcNamePair
              labels={[t.rowNameFr, t.rowNameEn]}
              values={[row.nameFr, row.nameEn]}
              change={(lang, value) =>
                set(lang === "fr" ? { nameFr: value } : { nameEn: value })
              }
              what={row.nameFr || tx.npcSheet.abilities}
              remove={() => set(null)}
            />
            <BilingualText
              labels={[t.effectFr, t.effectEn]}
              values={[row.textFr, row.textEn]}
              change={(lang, value) =>
                set(lang === "fr" ? { textFr: value } : { textEn: value })
              }
              references={p.references}
            />
          </div>
        );
      })}
    </NpcSection>
  );
}

export function Equipment(p: ExtraProps) {
  const { tx } = useCatalog();
  const t = tx.npcEditor;
  const { equipment } = p.draft;
  const add = () =>
    p.change({
      equipment: [...equipment, { key: newKey(equipment), fr: "", en: "" }],
    });
  return (
    <NpcSection
      title={tx.npcSheet.equipment}
      action={
        <Button variant="secondary" onClick={add}>
          {t.addItem}
        </Button>
      }
    >
      {equipment.map((row) => {
        const set = (part: Partial<typeof row> | null) =>
          p.change({ equipment: editedRows(equipment, row.key, part) });
        return (
          <NpcNamePair
            key={row.key}
            labels={[t.itemFr, t.itemEn]}
            values={[row.fr, row.en]}
            change={(lang, value) => set({ [lang]: value })}
            what={row.fr || tx.npcSheet.equipment}
            remove={() => set(null)}
          />
        );
      })}
    </NpcSection>
  );
}

export function Notes(p: ExtraProps & { references: References }) {
  const { tx } = useCatalog();
  const t = tx.npcEditor;
  return (
    <NpcSection title={tx.npcSheet.gmNotes}>
      <BilingualText
        labels={[t.notesFr, t.notesEn]}
        values={[p.draft.notesFr, p.draft.notesEn]}
        change={(lang, value) =>
          p.change(lang === "fr" ? { notesFr: value } : { notesEn: value })
        }
        references={p.references}
      />
    </NpcSection>
  );
}
