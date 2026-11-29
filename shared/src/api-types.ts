import type { Npc } from "./npc-schema.ts";

export type NpcRecord = Npc & { id: string; world: string; filename: string };
export type WorldSummary = { name: string; hasScenario: boolean };
export type ValidationWarning = {
  world: string;
  filename: string;
  message: string;
};
export type ApiDataResponse = {
  worlds: WorldSummary[];
  npcs: NpcRecord[];
  warnings: ValidationWarning[];
};
export type ApiErrorResponse = { error: string };
