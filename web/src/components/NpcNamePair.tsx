import { X } from "lucide-react";
import { useCatalog } from "../i18n/useCatalog";
import type { Bilingual } from "../utils/npcDraft";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";

type NpcNamePairProps = {
  /** The French and English field labels, and what they hold. */
  labels: [string, string];
  value: Bilingual;
  change: (value: Bilingual) => void;
  /** What the remove button names: the row, else its list. */
  what: string;
  remove: () => void;
};

/** A row's text in both Languages, and its removal (canvas NPC editor). */
export function NpcNamePair(p: NpcNamePairProps) {
  const { tx } = useCatalog();
  const removeLabel = tx.npcEditor.remove(p.what);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-1.5">
      <Input
        label={p.labels[0]}
        value={p.value.fr}
        onChange={(fr) => p.change({ ...p.value, fr })}
      />
      <Input
        label={p.labels[1]}
        value={p.value.en}
        onChange={(en) => p.change({ ...p.value, en })}
      />
      <Button
        variant="icon"
        icon={X}
        aria-label={removeLabel}
        title={removeLabel}
        onClick={p.remove}
      />
    </div>
  );
}
