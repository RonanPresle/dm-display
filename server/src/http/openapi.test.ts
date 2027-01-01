import { cp, mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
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
  apiTrackListResponseSchema,
  apiWorldsResponseSchema,
  translationReportSchema,
  OFFICIAL_RULES,
  OFFICIAL_SKILLS,
  OFFICIAL_TALENTS,
} from "@dm-display/shared";
import { API_PATHS } from "@dm-display/shared/openapi";
import { createAppServer, handlers } from "./app.ts";
import { operations, repoFile, validated } from "./test/contract.ts";

const OFFICIAL_ID = OFFICIAL_TALENTS[0]?.id ?? "";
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
    "worlds/escape/music.json",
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

/** What the contract's validator says of the response to one request. */
async function check(operationId: string, url: string, init?: RequestInit) {
  return validated(operationId, await fetch(url, init));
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
const talent = {
  tier: 1,
  activation: "passive",
  ranked: false,
  name: "Aim",
  description: "d",
};
/** A write that changes nothing: successful ones are in `writes.test.ts`. */
const write = (method: string, body?: object, headers = {}): RequestInit => ({
  method,
  headers: {
    ...(body && { "Content-Type": "application/json" }),
    ...headers,
  },
  ...(body && { body: JSON.stringify(body) }),
});
const stale = { "If-Match": '"stale"' };
const changing = (
  path: string,
  method: string,
  body: object,
  [existing, official]: readonly [string, string?],
) =>
  (
    [
      // First: the 503 test sends it, and a valid request is what gets one.
      [412, existing, stale],
      [400, ".hidden", stale],
      ...(official ? [[403, official, stale] as const] : []),
      [404, "nope", stale],
      [428, existing, {}],
    ] as const
  ).map(([status, id, headers]) => {
    const init = write(
      method,
      method === "DELETE" ? undefined : { ...body, id },
      headers,
    );
    return [status, `${path}/${id}`, init] as const;
  });
/** Every write operation of one catalog, by what its refusals need. */
const catalogWrites = (
  noun: string,
  path: string,
  body: object,
  ids: readonly [string, string?],
) => ({
  [`create${noun}`]: [
    [400, path, write("POST", {})] as const,
    [415, path, { method: "POST", body: "name=Aim" }] as const,
  ],
  [`replace${noun}`]: [
    ...changing(path, "PUT", body, ids),
    [415, `${path}/${ids[0]}`, { method: "PUT", headers: stale }] as const,
  ],
  [`delete${noun}`]: changing(path, "DELETE", body, ids),
});
const rule = { name: "Aim", description: "d" };
const illustration = {
  file: "maps/overview.png",
  title: "Map",
  category: "map",
  world: null,
};
const npc = {
  name: "Orc",
  type: "rival",
  characteristics: {
    brawn: 2,
    agility: 2,
    intellect: 2,
    cunning: 2,
    willpower: 2,
    presence: 2,
  },
  soak: 2,
  woundThreshold: 10,
  defense: { melee: 0, ranged: 0 },
};
const npcs = "/api/worlds/eldoria/npcs";
const upload = (path: string, unknownWorld?: string) => {
  const init = (type: string) => ({
    method: "POST",
    headers: { "Content-Type": type },
    body: "not an image",
  });
  return [
    [415, path, init("image/png")] as const,
    [415, path, init("text/plain")] as const,
    [400, `${path}/.hidden`, init("image/png")] as const,
    ...(unknownWorld ? [[404, unknownWorld, init("image/png")] as const] : []),
  ];
};
/** The refusals of one scope's track list; the 503 test sends the first. */
const trackList = (path: string) => [
  [412, path, write("PUT", { entries: [] }, stale)] as const,
  [400, path, write("PUT", {}, stale)] as const,
  [415, path, { method: "PUT", headers: stale }] as const,
  [428, path, write("PUT", { entries: [] })] as const,
];
const REQUESTS: Record<string, (readonly [number, string, RequestInit?])[]> = {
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
  replaceScenario: [
    [400, "/api/worlds/eldoria/scenario", write("PUT", {}, stale)],
    [403, "/api/worlds/escape/scenario", write("PUT", { markdown: "" }, stale)],
    [
      404,
      "/api/worlds/nowhere/scenario",
      write("PUT", { markdown: "" }, stale),
    ],
    [
      412,
      "/api/worlds/eldoria/scenario",
      write("PUT", { markdown: "" }, stale),
    ],
    [415, "/api/worlds/eldoria/scenario", { method: "PUT", headers: stale }],
    [428, "/api/worlds/eldoria/scenario", write("PUT", { markdown: "" })],
  ],
  getCommonMusic: list("/api/common/music"),
  replaceCommonMusic: trackList("/api/common/music"),
  getWorldMusic: [
    [200, "/api/worlds/eldoria/music"],
    [400, "/api/worlds/.hidden/music"],
    [403, "/api/worlds/escape/music"],
    [404, "/api/worlds/nowhere/music"],
  ],
  replaceWorldMusic: [
    ...trackList("/api/worlds/eldoria/music"),
    [400, "/api/worlds/.hidden/music", write("PUT", { entries: [] }, stale)],
    [403, "/api/worlds/escape/music", write("PUT", { entries: [] }, stale)],
    [404, "/api/worlds/nowhere/music", write("PUT", { entries: [] }, stale)],
  ],
  getTalent: entry("/api/talents", "iron-stance"),
  ...catalogWrites("Talent", "/api/talents", talent, [
    "iron-stance",
    OFFICIAL_ID,
  ]),
  ...catalogWrites(
    "Skill",
    "/api/skills",
    { ...rule, characteristic: "intellect" },
    ["lore", OFFICIAL_SKILLS[0]?.id ?? ""],
  ),
  ...catalogWrites("State", "/api/states", rule, [
    "prone",
    OFFICIAL_RULES.states[0]?.id ?? "",
  ]),
  ...catalogWrites("Quality", "/api/qualities", rule, [
    "keen",
    OFFICIAL_RULES.qualities[0]?.id ?? "",
  ]),
  getSkill: entry("/api/skills", "lore"),
  getState: entry("/api/states", "prone"),
  getQuality: entry("/api/qualities", "keen"),
  getIllustration: entry("/api/illustrations", "realm-map"),
  ...catalogWrites("Illustration", "/api/illustrations", illustration, [
    "realm-map",
  ]),
  getNpc: entry("/api/worlds/eldoria/npcs", "city-guard"),
  createNpc: [
    [400, npcs, write("POST", {})],
    [415, npcs, { method: "POST", body: "name=Orc" }],
    [404, "/api/worlds/nowhere/npcs", write("POST", npc)],
  ],
  replaceNpc: [
    ...changing(npcs, "PUT", npc, ["city-guard"]),
    [415, `${npcs}/city-guard`, { method: "PUT", headers: stale }],
  ],
  deleteNpc: changing(npcs, "DELETE", npc, ["city-guard"]),
  getCommonImage: image("/api/common/images"),
  getWorldImage: image("/api/worlds/eldoria/images"),
  createCommonImage: upload("/api/common/images/pnj"),
  createWorldImage: upload(
    "/api/worlds/eldoria/images/pnj",
    "/api/worlds/nowhere/images/pnj",
  ),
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
      Object.values(API_PATHS).flatMap((path) => {
        if (!("get" in path)) return [];
        const { get } = path;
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
      getCommonMusic: apiTrackListResponseSchema,
      getWorldMusic: apiTrackListResponseSchema,
    };
    expect(Object.keys(bodies).sort()).toEqual(Object.keys(views).sort());
    for (const [id, schema] of Object.entries(views))
      expect(bodies[id]).toBe(schema);
  });

  it.each(Object.entries(REQUESTS))(
    "describes every response of %s",
    async (operationId, requests) => {
      for (const [status, path, init] of requests) {
        const got = await check(operationId, ready + path, init);
        expect([path, got]).toEqual([path, { status, errors: null }]);
      }
    },
  );

  it.each(Object.entries(REQUESTS))(
    "describes the 503 of %s without a DATA_DIR",
    async (operationId, [first]) => {
      const url = unconfigured + (first?.[1] ?? "");
      expect(await check(operationId, url, first?.[2])).toEqual({
        status: 503,
        errors: null,
      });
    },
  );
});
