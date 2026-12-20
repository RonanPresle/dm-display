import { createRuleLookup, type RuleSources } from "../utils/ruleLookup";

/** A RuleLookup over the given sources, the others empty. */
export const ruleLookupOf = (sources: Partial<RuleSources>) =>
  createRuleLookup({
    states: [],
    qualities: [],
    skills: [],
    talents: [],
    ...sources,
  });
