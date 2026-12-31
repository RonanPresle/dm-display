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
  dataDirOf,
  namedScope,
  pathParams,
  type Handler,
  type ScopeOfRequest,
} from "./exchange.ts";
import { fail, sendInvalid } from "./send.ts";
import {
  ifMatch,
  isJson,
  readBody,
  refuse,
  sendSaved,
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
  return {
    create: async (_, x) => {
      const dataDir = await dataDirOf(x);
      if (dataDir === undefined) return;
      if (!isJson(x.req)) return fail(x.res, "unsupportedMediaType");
      const body = await readBody(x.req, newSchema, resource.freeText);
      if (!body.ok) return sendInvalid(x.res, body.issues);
      const made = await add(dataDir, body.value);
      if (!made.ok) return refuse(x, made);
      const location = `${url}/${made.entity.id}`;
      sendSaved(x, 201, key, made, { Location: location });
    },
    replace: async (context, x) => {
      const params = pathParams(entryParams, context, x);
      if (!params) return fail(x.res, "invalidPath");
      const dataDir = await dataDirOf(x);
      if (dataDir === undefined) return;
      if (!isJson(x.req)) return fail(x.res, "unsupportedMediaType");
      const expected = ifMatch(x.req);
      if (expected === undefined) return fail(x.res, "preconditionRequired");
      const body = await readBody(x.req, schema, resource.freeText);
      if (!body.ok) return sendInvalid(x.res, body.issues);
      if (body.value.id !== params.id)
        return sendInvalid(x.res, [
          { path: "/id", code: "invalidValue", params: { field: "id" } },
        ]);
      const saved = await replaceEntryOf(
        resource,
        dataDir,
        body.value,
        expected,
        scope(x),
      );
      if (!saved.ok) return refuse(x, saved);
      sendSaved(x, 200, key, saved, {});
    },
    remove: async (context, x) => {
      const params = pathParams(entryParams, context, x);
      if (!params) return fail(x.res, "invalidPath");
      const dataDir = await dataDirOf(x);
      if (dataDir === undefined) return;
      const expected = ifMatch(x.req);
      if (expected === undefined) return fail(x.res, "preconditionRequired");
      const gone = await deleteEntry(
        resource,
        dataDir,
        params.id,
        expected,
        scope(x),
      );
      if (!gone.ok) return refuse(x, gone);
      x.res.writeHead(204, { "Cache-Control": "no-store" }).end();
    },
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
