/** Which Rule editor the Rules drawer has open. */
import type { RuleKind } from "../api/client";

export type RuleEditorTarget =
  | { kind: "edit"; type: RuleKind; id: string }
  /** `sourceId` is the Rule duplicated; null creates a blank one. */
  | { kind: "create"; type: RuleKind; sourceId: string | null };

/** One key per draft: asking for the open one again keeps it. */
export function ruleTargetKey(target: RuleEditorTarget) {
  const id = target.kind === "edit" ? target.id : (target.sourceId ?? "");
  return `${target.kind}:${target.type}:${id}`;
}
