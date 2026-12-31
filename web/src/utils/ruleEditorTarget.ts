/** Which Rule editor the Rules drawer has open. */
import type { RuleKind } from "../api/client";

export type RuleEditorTarget =
  | { mode: "edit"; kind: RuleKind; id: string }
  /** `sourceId` is the Rule duplicated; null creates a blank one. */
  | { mode: "create"; kind: RuleKind; sourceId: string | null };

/** One key per draft: asking for the open one again keeps it. */
export function ruleTargetKey(target: RuleEditorTarget) {
  const id = target.mode === "edit" ? target.id : (target.sourceId ?? "");
  return `${target.mode}:${target.kind}:${id}`;
}
