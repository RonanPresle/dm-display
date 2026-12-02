import type { TalentRecord } from "@dm-display/shared";

export type TalentLookup = {
  get: (id: string) => TalentRecord | undefined;
};

export function createTalentLookup(
  talents: readonly TalentRecord[],
): TalentLookup {
  return {
    get: () => talents[0],
  };
}
