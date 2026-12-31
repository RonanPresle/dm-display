/** Which Illustration editor the Illustrations Page has open. */
import type { IllustrationCategory } from "./illustrationScope";

export type IllustrationEditorTarget =
  | { kind: "edit"; id: string }
  /** `world` is null for Common. */
  | { kind: "create"; world: string | null; category: IllustrationCategory };

/** One key per draft: asking for the open one again keeps it. */
export const illustrationTargetKey = (target: IllustrationEditorTarget) =>
  target.kind === "edit" ? `edit:${target.id}` : "create";
