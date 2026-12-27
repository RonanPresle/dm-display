import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  apiIllustrationsResponseSchema,
  apiMusicResponseSchema,
  apiNpcsResponseSchema,
  apiRulesResponseSchema,
  apiScenarioResponseSchema,
  apiSkillsResponseSchema,
  apiTalentsResponseSchema,
  apiWorldsResponseSchema,
  translationReportSchema,
} from "@dm-display/shared";
import { API_PATHS, openApiDocument } from "@dm-display/shared/openapi";
import { createAppServer, ENDPOINTS } from "./app.ts";

const doc = openApiDocument();
const FIXTURES = fileURLToPath(
  new URL("../../../e2e/fixtures/data", import.meta.url),
);

let server: Server;
let base = "";
beforeAll(async () => {
  server = createAppServer(FIXTURES);
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((r) => server.close(() => r())));

/** What the contract's validator says of the response to `GET url`. */
async function check(path: string, url: string) {
  const res = await fetch(base + url);
  const declared = doc.paths?.[path]?.get?.responses?.[res.status];
  const schema =
    declared && "content" in declared
      ? declared.content?.["application/json"]?.schema
      : undefined;
  if (!schema) return { status: res.status, errors: "undeclared response" };
  const validate = new Ajv2020({ strict: false }).compile({
    ...schema,
    components: doc.components,
  });
  validate(await res.json());
  return { status: res.status, errors: validate.errors ?? null };
}

describe("the API contract", () => {
  it("declares every GET the server routes, each with its own operationId", () => {
    const paths = Object.keys(doc.paths ?? {});
    expect(paths.sort()).toEqual(
      [
        ...Object.keys(ENDPOINTS),
        "/api/worlds/{world}/scenario",
        "/api/common/images/{path}",
        "/api/worlds/{world}/images/{path}",
      ].sort(),
    );
    const ids = Object.values(API_PATHS).map((p) => p.get.operationId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("uses the schema of each view's type as its body, not a copy", () => {
    const bodies = Object.fromEntries(
      Object.values(API_PATHS).flatMap(({ get }) => {
        const content = get.responses[200].content ?? {};
        const body =
          "application/json" in content
            ? content["application/json"]
            : undefined;
        return body && "schema" in body ? [[get.operationId, body.schema]] : [];
      }),
    );
    const views = {
      listWorlds: apiWorldsResponseSchema,
      listSkills: apiSkillsResponseSchema,
      listRules: apiRulesResponseSchema,
      listTalents: apiTalentsResponseSchema,
      listNpcs: apiNpcsResponseSchema,
      listMusic: apiMusicResponseSchema,
      listIllustrations: apiIllustrationsResponseSchema,
      getTranslationReport: translationReportSchema,
      getScenario: apiScenarioResponseSchema,
    };
    expect(Object.keys(bodies).sort()).toEqual(Object.keys(views).sort());
    for (const [id, schema] of Object.entries(views))
      expect(bodies[id]).toBe(schema);
  });

  it.each(Object.keys(ENDPOINTS))("describes what %s returns", async (path) => {
    expect(await check(path, path)).toEqual({ status: 200, errors: null });
  });

  it("describes the Scenario and its missing-file error", async () => {
    const path = "/api/worlds/{world}/scenario";
    expect(await check(path, "/api/worlds/eldoria/scenario")).toEqual({
      status: 200,
      errors: null,
    });
    expect(await check(path, "/api/worlds/nowhere/scenario")).toEqual({
      status: 404,
      errors: null,
    });
  });
});
