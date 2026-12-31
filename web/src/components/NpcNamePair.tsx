import { X } from "lucide-react";
import { useCatalog } from "../i18n/useCatalog";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";

type NpcNamePairProps = {
  /** The French and English field labels, and what they hold. */
  labels: [string, string];
  values: [string, string];
  change: (language: "fr" | "en", value: string) => void;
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
        value={p.values[0]}
        onChange={(value) => p.change("fr", value)}
      />
      <Input
        label={p.labels[1]}
        value={p.values[1]}
        onChange={(value) => p.change("en", value)}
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
