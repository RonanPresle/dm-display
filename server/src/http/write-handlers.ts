/** POST, PUT and DELETE of the entries of the one catalog resource. */
import type { z } from "zod";
import {
  ruleEntrySchema,
  skillEntrySchema,
  talentSchema,
} from "@dm-display/shared";
import {
  entryParams,
  illustrationSchema,
  newIllustrationSchema,
  newRuleSchema,
  newSkillSchema,
  newTalentSchema,
} from "@dm-display/shared/openapi";
import {
  ILLUSTRATIONS,
  QUALITIES,
  SKILLS,
  STATES,
  TALENTS,
  type CatalogResource,
} from "../domain/catalog-resource.ts";
import {
  createEntry,
  createIllustration,
  deleteEntry,
  replaceEntryOf,
} from "../domain/catalog-writes.ts";
import type { Saved, WriteFailure } from "../domain/result.ts";
import {
  anyScope,
  namedScope,
  noParams,
  paramsOf,
  type Handler,
  type ScopeOfRequest,
} from "./exchange.ts";
import {
  createHandler,
  deleteHandler,
  replaceHandler,
} from "./write-exchange.ts";

type Writes<
  Item extends { id: string },
  E extends { id: string },
  S extends { id: string },
> = {
  /** The entity's key in the body, and its collection's URL. */
  key: string;
  url: string;
  resource: CatalogResource<Item, E, S>;
  schema: z.ZodType<E>;
  newSchema: z.ZodType<Omit<E, "id">>;
  /** Which of two entries with one id a PUT or DELETE is about. */
  scope: ScopeOfRequest;
  /** Creates the entry: `createEntry`, or what may refuse it. */
  add: (
    dataDir: string,
    value: Omit<E, "id">,
  ) => Promise<Saved<E> | WriteFailure>;
};

function catalogWrites<
  Item extends { id: string },
  E extends { id: string },
  S extends { id: string },
>({
  key,
  url,
  resource,
  schema,
  newSchema,
  scope,
  add,
}: Writes<Item, E, S>): Record<"create" | "replace" | "remove", Handler> {
  const { freeText } = resource;
  const params = paramsOf(entryParams);
  return {
    create: createHandler({
      params: noParams,
      schema: newSchema,
      freeText,
      key,
      create: (dataDir, _, value) => add(dataDir, value),
      location: ({ entity }) => `${url}/${entity.id}`,
    }),
    replace: replaceHandler({
      params,
      schema,
      freeText,
      key,
      check: ({ id }, value) =>
        value.id === id
          ? []
          : [{ path: "/id", code: "invalidValue", params: { field: "id" } }],
      save: (dataDir, _, value, expected, x) =>
        replaceEntryOf(resource, dataDir, value, expected, scope(x)),
    }),
    remove: deleteHandler(params, (dataDir, { id }, expected, x) =>
      deleteEntry(resource, dataDir, id, expected, scope(x)),
    ),
  };
}

const talents = catalogWrites({
  key: "talent",
  url: "/api/talents",
  resource: TALENTS,
  scope: anyScope,
  schema: talentSchema,
  newSchema: newTalentSchema,
  add: (dataDir, value) => createEntry(TALENTS, dataDir, value),
});

const skills = catalogWrites({
  key: "skill",
  url: "/api/skills",
  resource: SKILLS,
  scope: anyScope,
  schema: skillEntrySchema,
  newSchema: newSkillSchema,
  add: (dataDir, value) => createEntry(SKILLS, dataDir, value),
});

const states = catalogWrites({
  key: "state",
  url: "/api/states",
  resource: STATES,
  scope: anyScope,
  schema: ruleEntrySchema,
  newSchema: newRuleSchema,
  add: (dataDir, value) => createEntry(STATES, dataDir, value),
});

const qualities = catalogWrites({
  key: "quality",
  url: "/api/qualities",
  resource: QUALITIES,
  scope: anyScope,
  schema: ruleEntrySchema,
  newSchema: newRuleSchema,
  add: (dataDir, value) => createEntry(QUALITIES, dataDir, value),
});

const illustrations = catalogWrites({
  key: "illustration",
  url: "/api/illustrations",
  resource: ILLUSTRATIONS,
  scope: namedScope,
  schema: illustrationSchema,
  newSchema: newIllustrationSchema,
  add: createIllustration,
});

export const writeHandlers = {
  createIllustration: illustrations.create,
  replaceIllustration: illustrations.replace,
  deleteIllustration: illustrations.remove,
  createTalent: talents.create,
  replaceTalent: talents.replace,
  deleteTalent: talents.remove,
  createSkill: skills.create,
  replaceSkill: skills.replace,
  deleteSkill: skills.remove,
  createState: states.create,
  replaceState: states.replace,
  deleteState: states.remove,
  createQuality: qualities.create,
  replaceQuality: qualities.replace,
  deleteQuality: qualities.remove,
};
