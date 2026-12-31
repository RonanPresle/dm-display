/** Which Illustration editor the Illustrations Page has open. */
import type { IllustrationCategory } from "./illustrationScope";

export type IllustrationEditorTarget =
  /** `world` tells apart two entries with one id. */
  | { kind: "edit"; id: string; world: string | null }
  /** `world` is null for Common. */
  | { kind: "create"; world: string | null; category: IllustrationCategory };

/** One key per draft: asking for the open one again keeps it. */
export const illustrationTargetKey = (target: IllustrationEditorTarget) =>
  target.kind === "edit" ? `edit:${target.world ?? ""}/${target.id}` : "create";
