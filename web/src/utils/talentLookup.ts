import type { TalentRecord } from "@dm-display/shared";

export type TalentLookup = {
  get: (id: string) => TalentRecord | undefined;
};

const normalize = (value: string): string => value.trim().toLowerCase();

export function createTalentLookup(
  talents: readonly TalentRecord[],
): TalentLookup {
  const byId = new Map<string, TalentRecord>();
  for (const talent of talents) {
    byId.set(normalize(talent.id), talent);
  }
  return {
    get: (id) => byId.get(normalize(id)),
  };
}

export const EMPTY_TALENT_LOOKUP: TalentLookup = createTalentLookup([]);
