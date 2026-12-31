import { adversaryTypeSchema, slug } from "@dm-display/shared";
import type { ReactNode } from "react";
import { translateError } from "../i18n/catalog";
import { worldImageUrl } from "../api/client";
import { useCatalog } from "../i18n/useCatalog";
import type { Fetch, Refusal } from "../utils/apiResponse";
import { entryIssues } from "../utils/editorState";
import { CHARACTERISTICS } from "../utils/npcDisplay";
import type { NpcDraft } from "../utils/npcDraft";
import { FieldError } from "./EditorPanel";
import { ImagePicker } from "./ImagePicker";
import { NpcMoveNote } from "./NpcMoveNote";
import { Input } from "./ui/Input";
import { Select } from "./ui/Select";

export type NpcFieldsProps = {
  draft: NpcDraft;
  change: (part: Partial<NpcDraft>) => void;
  refusal: Refusal | null;
  /** The French name is blank and a save was asked. */
  nameMissing: boolean;
  /** Every World the NPC can go in. */
  worlds: readonly string[];
  /** The file edited; null for a new NPC. */
  saved: { world: string; stem: string } | null;
  fetchFn: Fetch;
};

type SectionProps = {
  title: string;
  /** The section's button, at the end of its heading. */
  action?: ReactNode;
  children: ReactNode;
};

/** A ruled part of the NPC form (canvas NPC editor headings). */
export function NpcSection({ title, action, children }: SectionProps) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-divider pt-2.5">
        <h4 className="font-heading text-lg font-semibold">{title}</h4>
        {action}
      </div>
      {children}
    </section>
  );
}

const DERIVED = [
  "soak",
  "woundThreshold",
  "strainThreshold",
  "melee",
  "ranged",
] as const;

/** The portrait frame, with the picture chosen or saved (canvas NPC editor). */
function Portrait({ draft, change, saved }: NpcFieldsProps) {
  const { tx } = useCatalog();
  const t = tx.npcEditor;
  // A move copies the portrait on save: until then it is where it was saved.
  const url = draft.portrait
    ? worldImageUrl(saved?.world ?? draft.world, draft.portrait)
    : null;
  const filled = draft.picked !== null || url !== null;
  return (
    <ImagePicker
      picked={draft.picked}
      url={url}
      onPick={(picked) => change({ picked })}
      // Only the NPC lets go of the file, which stays on disk.
      removal={
        filled
          ? {
              label: t.portraitRemove,
              onRemove: () => change({ portrait: undefined, picked: null }),
            }
          : undefined
      }
      label={t.portrait}
      drop={t.portraitDrop}
      replace={t.portraitReplace}
      hint={t.portraitHint}
      shape="aspect-[4/5]"
      fit="object-cover"
    />
  );
}

/** Who the NPC is: its names, World and type, and the file it is in. */
function Identity(p: NpcFieldsProps) {
  const { tx } = useCatalog();
  const t = tx.npcEditor;
  const { draft, change, saved } = p;
  const moved = saved !== null && draft.world !== saved.world;
  // The server may add `-2`, `-3`… to a new file's name.
  const name = draft.name.fr.trim() || draft.name.en.trim();
  const newStem = name ? slug(name, "npc") : "…";
  const stem = saved && !moved ? saved.stem : newStem;
  const nameErrors = p.nameMissing
    ? [t.nameRequired]
    : entryIssues(p.refusal).name.map((i) =>
        translateError(tx, i.code, i.params),
      );
  return (
    <div className="grid grid-cols-[150px_minmax(0,1fr)] items-start gap-4">
      <Portrait {...p} />
      <div className="flex min-w-0 flex-col gap-2.5">
        <Input
          label={t.nameFr}
          value={draft.name.fr}
          onChange={(fr) => change({ name: { ...draft.name, fr } })}
          aria-invalid={nameErrors.length > 0}
        />
        <Input
          label={t.nameEn}
          value={draft.name.en}
          onChange={(en) => change({ name: { ...draft.name, en } })}
        />
        {nameErrors.map((m) => (
          <FieldError key={m} message={m} />
        ))}
        <div className="grid grid-cols-2 gap-2.5">
          <Select
            label={tx.shell.world}
            value={draft.world}
            options={p.worlds.map((w) => ({ value: w, label: w }))}
            onChange={(world) => change({ world })}
          />
          <Select
            label={t.type}
            value={draft.type}
            options={adversaryTypeSchema.options.map((value) => ({
              value,
              label: tx.adversaryTypes[value],
            }))}
            onChange={(value) => {
              const type = adversaryTypeSchema.safeParse(value).data;
              if (type) change({ type });
            }}
          />
        </div>
        {moved && (
          <NpcMoveNote from={saved} to={draft.world} fetchFn={p.fetchFn} />
        )}
        <p className="font-mono text-[11.5px] text-neutral-700">
          {t.file(`worlds/${draft.world}/npcs/${stem}.json`)}
        </p>
      </div>
    </div>
  );
}

/** The NPC editor's identity, characteristics and derived values. */
export function NpcFields(p: NpcFieldsProps) {
  const { tx } = useCatalog();
  const t = tx.npcEditor;
  const { draft, change } = p;
  // Only a nemesis has a strain threshold.
  const derived = DERIVED.filter(
    (key) => key !== "strainThreshold" || draft.type === "nemesis",
  );
  return (
    <>
      <Identity {...p} />
      <NpcSection title={t.characteristics}>
        <div className="grid grid-cols-6 gap-2">
          {CHARACTERISTICS.map((key) => (
            <Input
              key={key}
              type="number"
              min={1}
              max={6}
              label={tx.npcSheet.characteristicNames[key]}
              value={draft.characteristics[key]}
              onChange={(value) =>
                change({
                  characteristics: { ...draft.characteristics, [key]: value },
                })
              }
            />
          ))}
        </div>
      </NpcSection>
      <NpcSection title={t.derived}>
        <div className="grid grid-cols-5 items-end gap-2">
          {derived.map((key) => (
            <Input
              key={key}
              type="number"
              min={0}
              label={t[key]}
              value={draft[key]}
              onChange={(value) => change({ [key]: value })}
            />
          ))}
        </div>
      </NpcSection>
    </>
  );
}
