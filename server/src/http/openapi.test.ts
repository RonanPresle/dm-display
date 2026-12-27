import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  apiIllustrationResponseSchema,
  apiIllustrationsResponseSchema,
  apiNpcResponseSchema,
  apiQualityResponseSchema,
  apiSkillResponseSchema,
  apiStateResponseSchema,
  apiTalentResponseSchema,
  apiMusicResponseSchema,
  apiNpcsResponseSchema,
  apiRulesResponseSchema,
  apiScenarioResponseSchema,
  apiSkillsResponseSchema,
  apiTalentsResponseSchema,
  apiWorldsResponseSchema,
  translationReportSchema,
} from "@dm-display/shared";
import { API_PATHS } from "@dm-display/shared/openapi";
import { createAppServer, handlers } from "./app.ts";

interface Declared {
  operationId: string;
  responses: Record<
    string,
    { content?: Record<string, { schema?: object }> } | undefined
  >;
}
interface Contract {
  paths: Record<string, { get: Declared }>;
  components: object;
}

const repoFile = (path: string) =>
  fileURLToPath(new URL(`../../../${path}`, import.meta.url));
const contract: Contract = JSON.parse(
  await readFile(repoFile("openapi.json"), "utf8"),
);
const operations = Object.entries(contract.paths).map(([path, { get }]) => ({
  path,
  ...get,
}));

const dirs: string[] = [];
const servers: Server[] = [];
async function serve(dataDir: string | undefined) {
  const server = createAppServer(dataDir);
  servers.push(server);
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

let ready = "";
let unconfigured = "";
beforeAll(async () => {
  const dataDir = await mkdtemp(join(tmpdir(), "dm-contract-"));
  dirs.push(dataDir);
  await cp(repoFile("e2e/fixtures/data"), dataDir, { recursive: true });
  for (const scope of ["common", join("worlds", "eldoria")]) {
    await mkdir(join(dataDir, scope, "images"), { recursive: true });
    await writeFile(join(dataDir, scope, "images", "a.png"), "png");
  }
  const outside = await mkdtemp(join(tmpdir(), "dm-outside-"));
  dirs.push(outside);
  await writeFile(join(outside, "secret"), "secret");
  await mkdir(join(dataDir, "worlds", "escape"));
  for (const link of [
    "common/images/link.png",
    "worlds/eldoria/images/link.png",
    "worlds/escape/scenario.md",
  ])
    await symlink(join(outside, "secret"), join(dataDir, link));
  ready = await serve(dataDir);
  unconfigured = await serve(undefined);
});
afterAll(async () => {
  await Promise.all(
    servers.map((s) => new Promise<void>((r) => s.close(() => r()))),
  );
  await Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true })));
});

/** What the contract's validator says of the response to `GET url`. */
async function check(operationId: string, url: string) {
  return validated(operationId, await fetch(url));
}

async function validated(operationId: string, res: Response) {
  const declared = operations.find((o) => o.operationId === operationId)
    ?.responses[res.status];
  const type = res.headers.get("content-type")?.split(";")[0] ?? "";
  const schema = declared?.content?.[type]?.schema;
  if (!schema) return { status: res.status, errors: "undeclared response" };
  if (type !== "application/json") return { status: res.status, errors: null };
  const validate = new Ajv2020({ strict: false }).compile({
    ...schema,
    components: contract.components,
  });
  validate(await res.json());
  return { status: res.status, errors: validate.errors ?? null };
}

/** Requests of every operation: the status each answers with. */
const list = (path: string) => [[200, path] as const];
const image = (scope: string) => [
  [200, `${scope}/a.png`] as const,
  [400, `${scope}/.hidden/a.png`] as const,
  [403, `${scope}/link.png`] as const,
  [404, `${scope}/missing.png`] as const,
  [415, `${scope}/a.txt`] as const,
];
const entry = (path: string, id: string) => [
  [200, `${path}/${id}`] as const,
  [400, `${path}/.hidden`] as const,
  [404, `${path}/nope`] as const,
];
const REQUESTS: Record<string, (readonly [number, string])[]> = {
  listWorlds: list("/api/worlds"),
  listSkills: list("/api/skills"),
  listRules: list("/api/rules"),
  listTalents: list("/api/talents"),
  listNpcs: list("/api/npcs"),
  listMusic: list("/api/music"),
  listIllustrations: list("/api/illustrations"),
  getTranslationReport: list("/api/translations"),
  getScenario: [
    [200, "/api/worlds/eldoria/scenario"],
    [400, "/api/worlds/.hidden/scenario"],
    [403, "/api/worlds/escape/scenario"],
    [404, "/api/worlds/nowhere/scenario"],
  ],
  getTalent: entry("/api/talents", "iron-stance"),
  getSkill: entry("/api/skills", "lore"),
  getState: entry("/api/states", "prone"),
  getQuality: entry("/api/qualities", "keen"),
  getIllustration: entry("/api/illustrations", "realm-map"),
  getNpc: entry("/api/worlds/eldoria/npcs", "city-guard"),
  getCommonImage: image("/api/common/images"),
  getWorldImage: image("/api/worlds/eldoria/images"),
};

describe("the API contract", () => {
  it("has one handler per operation of openapi.json, and no other", () => {
    expect(Object.keys(handlers).sort()).toEqual(
      operations.map((o) => o.operationId).sort(),
    );
  });

  it("has a contract test for every operation of openapi.json", () => {
    expect(Object.keys(REQUESTS).sort()).toEqual(
      operations.map((o) => o.operationId).sort(),
    );
  });

  it("gives each operation its own operationId", () => {
    const ids = operations.map((o) => o.operationId);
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
      getTalent: apiTalentResponseSchema,
      getSkill: apiSkillResponseSchema,
      getState: apiStateResponseSchema,
      getQuality: apiQualityResponseSchema,
      getIllustration: apiIllustrationResponseSchema,
      getNpc: apiNpcResponseSchema,
    };
    expect(Object.keys(bodies).sort()).toEqual(Object.keys(views).sort());
    for (const [id, schema] of Object.entries(views))
      expect(bodies[id]).toBe(schema);
  });

  it.each(Object.entries(REQUESTS))(
    "describes every response of %s",
    async (operationId, requests) => {
      for (const [status, path] of requests) {
        expect([path, await check(operationId, ready + path)]).toEqual([
          path,
          { status, errors: null },
        ]);
      }
    },
  );

  it.each(Object.entries(REQUESTS))(
    "describes the 503 of %s without a DATA_DIR",
    async (operationId, [first]) => {
      const url = unconfigured + (first?.[1] ?? "");
      expect(await check(operationId, url)).toEqual({
        status: 503,
        errors: null,
      });
    },
  );
});
