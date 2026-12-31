import type { MusicTrack } from "@dm-display/shared";

/** What the track editor is open on. */
export type TrackEditorTarget =
  /** `world` preselected, null for Common. */
  { kind: "new"; world: string | null } | { kind: "edit"; track: MusicTrack };

export const trackTargetKey = (target: TrackEditorTarget) =>
  target.kind === "new" ? "new" : `edit:${target.track.id}`;
