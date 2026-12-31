/** Which talent editor the Talents Page has open. */
import type { TalentRecord } from "@dm-display/shared";

export type TalentEditorTarget =
  | { kind: "edit"; id: string }
  /** `source` is the talent duplicated; null creates a blank one. */
  | { kind: "create"; source: TalentRecord | null };

/** One key per draft: asking for the open one again keeps it. */
export function targetKey(target: TalentEditorTarget) {
  if (target.kind === "edit") return `edit:${target.id}`;
  return `create:${target.source?.id ?? ""}`;
}
