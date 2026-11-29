import type { NpcRecord } from "@dm-display/shared";
import { NpcCard } from "./NpcCard";

export type NpcCardsViewProps = {
  npcs: NpcRecord[];
  showWorld: boolean;
};

export function NpcCardsView({ npcs, showWorld }: NpcCardsViewProps) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-300">{npcs.length} NPCs</p>
      <div className="grid items-start gap-4 md:grid-cols-2">
        {npcs.map((npc) => (
          <NpcCard key={npc.id} npc={npc} showWorld={showWorld} />
        ))}
      </div>
    </div>
  );
}
