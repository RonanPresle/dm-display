import type { NpcDraft } from "./npcDraft";

/** What the NPC editor is open on: an NPC, or a new one from `initial`. */
export type NpcEditorTarget =
  | { kind: "edit"; id: string }
  /** `sourceId` is the NPC duplicated, null for a blank one. */
  | { kind: "create"; sourceId: string | null; initial: NpcDraft };

export const npcTargetKey = (target: NpcEditorTarget) =>
  target.kind === "edit"
    ? `edit:${target.id}`
    : `create:${target.sourceId ?? ""}`;
