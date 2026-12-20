import {
  apiIllustrationsResponseSchema,
  apiMusicResponseSchema,
  apiNpcsResponseSchema,
  apiRulesResponseSchema,
  apiSkillsResponseSchema,
  apiTalentsResponseSchema,
  apiWorldsResponseSchema,
  translationReportSchema,
} from "@dm-display/shared";
import type { Fetch } from "../utils/apiResponse";
import { useApiResource } from "./useApiResource";

const NO_WORLDS = {
  worlds: [],
  warnings: [],
};
const NO_RULES = {
  states: [],
  qualities: [],
  criticalInjuries: [],
  warnings: [],
};
const NO_TALENTS = {
  talents: [],
  warnings: [],
};
const NO_NPCS = {
  npcs: [],
  warnings: [],
};
const NO_TRACKS = {
  tracks: [],
  warnings: [],
};
const NO_REPORT = {
  complete: true,
  coverage: [],
  missing: [],
};
const NO_SKILLS = {
  skills: [],
  warnings: [],
};
const NO_ILLUSTRATIONS = {
  illustrations: [],
  warnings: [],
};

/** The Worlds of DATA_DIR; its error is the shell's DATA_DIR banner. */
export const useWorlds = (fetchFn?: Fetch) =>
  useApiResource("/api/worlds", apiWorldsResponseSchema, NO_WORLDS, fetchFn);

/** The fixed rule files; its error shows inside the Pages that cite rules. */
export const useRules = (fetchFn?: Fetch) =>
  useApiResource("/api/rules", apiRulesResponseSchema, NO_RULES, fetchFn);

/** Every talent; its error shows inside the Pages that cite talents. */
export const useTalents = (fetchFn?: Fetch) =>
  useApiResource("/api/talents", apiTalentsResponseSchema, NO_TALENTS, fetchFn);

/** Every World's NPCs; its error shows inside the NPC and Combat Pages. */
export const useNpcs = (fetchFn?: Fetch) =>
  useApiResource("/api/npcs", apiNpcsResponseSchema, NO_NPCS, fetchFn);

/** Every track; its error shows in the music bar. */
export const useMusic = (fetchFn?: Fetch) =>
  useApiResource("/api/music", apiMusicResponseSchema, NO_TRACKS, fetchFn);

/** The missing Translations; its error shows inside the Translations drawer. */
export const useTranslations = (fetchFn?: Fetch) =>
  useApiResource(
    "/api/translations",
    translationReportSchema,
    NO_REPORT,
    fetchFn,
  );

/** The Skills of Common, shown by NPC sheets. */
export const useSkills = (fetchFn?: Fetch) =>
  useApiResource("/api/skills", apiSkillsResponseSchema, NO_SKILLS, fetchFn);

/** Every Illustration of Common and the Worlds; its error shows inside its Page. */
export const useIllustrations = (fetchFn?: Fetch) =>
  useApiResource(
    "/api/illustrations",
    apiIllustrationsResponseSchema,
    NO_ILLUSTRATIONS,
    fetchFn,
  );
