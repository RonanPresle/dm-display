import type { TalentRecord } from "@dm-display/shared";

export type TalentLookup = {
  get: (id: string) => TalentRecord | undefined;
};

export function createTalentLookup(
  talents: readonly TalentRecord[],
): TalentLookup {
  const byId = new Map<string, TalentRecord>();
  for (const talent of talents) {
    byId.set(talent.id, talent);
  }
  return {
    get: (id) => byId.get(id),
  };
}
