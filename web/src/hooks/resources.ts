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
import { useApiResource } from "./useApiResource";

/** The Worlds of DATA_DIR; its error is the shell's DATA_DIR banner. */
export const useWorlds = () =>
  useApiResource("/api/worlds", apiWorldsResponseSchema, {
    worlds: [],
    warnings: [],
  });

/** The fixed rule files; its error shows inside the Pages that cite rules. */
export const useRules = () =>
  useApiResource("/api/rules", apiRulesResponseSchema, {
    states: [],
    qualities: [],
    criticalInjuries: [],
    warnings: [],
  });

/** Every talent; its error shows inside the Pages that cite talents. */
export const useTalents = () =>
  useApiResource("/api/talents", apiTalentsResponseSchema, {
    talents: [],
    warnings: [],
  });

/** Every World's NPCs; its error shows inside the NPC and Combat Pages. */
export const useNpcs = () =>
  useApiResource("/api/npcs", apiNpcsResponseSchema, {
    npcs: [],
    warnings: [],
  });

/** Every track; its error shows in the music bar. */
export const useMusic = () =>
  useApiResource("/api/music", apiMusicResponseSchema, {
    tracks: [],
    warnings: [],
  });

/** The missing Translations; its error shows inside the Translations drawer. */
export const useTranslations = () =>
  useApiResource("/api/translations", translationReportSchema, {
    complete: true,
    coverage: [],
    missing: [],
  });

/** The Skills of Common, shown by NPC sheets. */
export const useSkills = () =>
  useApiResource("/api/skills", apiSkillsResponseSchema, {
    skills: [],
    warnings: [],
  });

/** Every Illustration of Common and the Worlds; its error shows inside its Page. */
export const useIllustrations = () =>
  useApiResource("/api/illustrations", apiIllustrationsResponseSchema, {
    illustrations: [],
    warnings: [],
  });
