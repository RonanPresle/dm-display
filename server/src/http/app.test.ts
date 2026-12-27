import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { request, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { buffer } from "node:stream/consumers";
import { afterEach, describe, expect, it } from "vitest";
import {
  OFFICIAL_CRITICAL_INJURIES,
  OFFICIAL_QUALITIES,
  OFFICIAL_SKILLS,
  OFFICIAL_STATES,
} from "@dm-display/shared";
import { createAppServer } from "./app.ts";

const dirs: string[] = [];
const servers: Server[] = [];

async function mkDir() {
  const d = await mkdtemp(join(tmpdir(), "dm-app-"));
  dirs.push(d);
  return d;
}
async function write(file: string, content: string | Uint8Array) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
}
async function serve(dataDir?: string) {
  const s = createAppServer(dataDir);
  servers.push(s);
  await new Promise<void>((r) => s.listen(0, "127.0.0.1", r));
  const { port } = s.address() as AddressInfo;
  return async (
    path: string,
    method = "GET",
    headers: Record<string, string> = {},
  ) => {
    const r = await new Promise<IncomingMessage>((res, rej) =>
      request({ hostname: "127.0.0.1", port, path, method, headers }, res)
        .on("error", rej)
        .end(),
    );
    const buf = await buffer(r);
    return {
      status: r.statusCode ?? 0,
      headers: r.headers,
      buf,
      body: buf.toString("utf8"),
    };
  };
}
const asJson = (r: { status: number; body: string }) => [
  r.status,
  JSON.parse(r.body),
];
const err = (code: string) => ({ error: { code, params: {} } });

afterEach(async () => {
  await Promise.all([
    ...servers
      .splice(0)
      .map((s) => new Promise<void>((r) => s.close(() => r()))),
    ...dirs.splice(0).map((d) => rm(d, { recursive: true, force: true })),
  ]);
});

const keys = "brawn,agility,intellect,cunning,willpower,presence".split(",");
const npcJson = JSON.stringify({
  name: "Guard",
  type: "rival",
  characteristics: Object.fromEntries(keys.map((k) => [k, 2])),
  soak: 4,
  woundThreshold: 12,
  defense: { melee: 1, ranged: 0 },
});

describe("createAppServer", () => {
  it("GET /api/npcs returns every World's NPCs and warnings, no-store", async () => {
    const root = await mkDir();
    const npcs = (w: string) => join(root, "worlds", w, "npcs");
    await write(join(npcs("eldoria"), "guard.json"), npcJson);
    await write(join(npcs("eldoria"), "bad.json"), "{");
    await write(join(npcs("frostholm"), "mage.json"), npcJson);
    const get = await serve(root);
    const r = await get("/api/npcs");
    expect(r.status).toBe(200);
    expect(r.headers["cache-control"]).toBe("no-store");
    expect(r.headers["content-type"]).toContain("application/json");
    const d = JSON.parse(r.body);
    expect(
      d.npcs.map((n: { id: string; world: string }) => [n.id, n.world]),
    ).toEqual([
      ["eldoria/guard", "eldoria"],
      ["frostholm/mage", "frostholm"],
    ]);
    expect(d.warnings).toMatchObject([
      { path: "worlds/eldoria/npcs/bad.json", code: "invalidJson" },
    ]);
  });

  it("GET /api/npcs warns on an NPC citing an unknown rule or talent", async () => {
    const root = await mkDir();
    const notes = "[[states:nope]] [[talents:ghost]]";
    const guard = { ...JSON.parse(npcJson), notes };
    const file = join(root, "worlds", "w", "npcs", "guard.json");
    await write(file, JSON.stringify(guard));
    const path = "worlds/w/npcs/guard.json";
    expect(asJson(await (await serve(root))("/api/npcs"))[1].warnings).toEqual([
      { path, code: "unknownRule", params: { ref: "states:nope" } },
      { path, code: "unknownTalent", params: { ref: "talents:ghost" } },
    ]);
  });

  it("GET /api/rules returns the fixed rule files and reflects disk edits", async () => {
    const root = await mkDir();
    const file = join(root, "common", "rules", "states.json");
    const e = (name: string) => ({ id: "stunned", name, description: "D" });
    const put = (n: string) => write(file, JSON.stringify({ entries: [e(n)] }));
    await put("S1");
    await write(join(root, "common", "rules", "spells.json"), "{}");
    const get = await serve(root);
    const r = await get("/api/rules");
    expect(r.headers["cache-control"]).toBe("no-store");
    expect(asJson(r)).toEqual([
      200,
      {
        states: [...OFFICIAL_STATES, e("S1")],
        qualities: OFFICIAL_QUALITIES,
        criticalInjuries: OFFICIAL_CRITICAL_INJURIES,
        warnings: [
          {
            path: "common/rules/spells.json",
            code: "unknownRulesFile",
            params: {},
          },
        ],
      },
    ]);
    await put("S2");
    expect(asJson(await get("/api/rules"))[1].states).toEqual([
      ...OFFICIAL_STATES,
      e("S2"),
    ]);
  });

  it("GET /api/rules serves the Official states and qualities with an empty DATA_DIR", async () => {
    const get = await serve(await mkDir());
    expect(asJson(await get("/api/rules"))).toEqual([
      200,
      {
        states: OFFICIAL_STATES,
        qualities: OFFICIAL_QUALITIES,
        criticalInjuries: OFFICIAL_CRITICAL_INJURIES,
        warnings: [],
      },
    ]);
  });

  it("GET /api/rules drops a Custom Rule reusing an Official id", async () => {
    const root = await mkDir();
    const file = join(root, "common", "rules", "states.json");
    const mine = { id: "stunned", name: "S", description: "D" };
    const entries = [{ id: "staggered", name: "X", description: "Y" }, mine];
    await write(file, JSON.stringify({ entries }));
    const [, body] = asJson(await (await serve(root))("/api/rules"));
    expect(body.states).toEqual([...OFFICIAL_STATES, mine]);
    expect(body.warnings).toEqual([
      {
        path: "common/rules/states.json",
        code: "duplicateRuleId",
        params: { field: "entries.0.id", id: "staggered" },
      },
    ]);
  });

  it("GET /api/rules drops a Custom quality reusing an Official id", async () => {
    const root = await mkDir();
    const file = join(root, "common", "rules", "qualities.json");
    const mine = { id: "keen", name: "K", description: "D" };
    const entries = [{ id: "pierce", name: "X", description: "Y" }, mine];
    await write(file, JSON.stringify({ entries }));
    const [, body] = asJson(await (await serve(root))("/api/rules"));
    expect(body.qualities).toEqual([...OFFICIAL_QUALITIES, mine]);
    expect(body.warnings).toEqual([
      {
        path: "common/rules/qualities.json",
        code: "duplicateRuleId",
        params: { field: "entries.0.id", id: "pierce" },
      },
    ]);
  });

  it("GET /api/rules returns the Official critical injury table with an empty DATA_DIR", async () => {
    const [status, body] = asJson(
      await (
        await serve(await mkDir())
      )("/api/rules"),
    );
    expect(status).toBe(200);
    expect(body.warnings).toEqual([]);
    expect(body.criticalInjuries).toHaveLength(29);
    expect(body.criticalInjuries[0]).toMatchObject({
      min: 1,
      max: 5,
      name: { fr: "Petite entaille", en: "Minor Nick" },
      source: "core",
    });
    expect(body.criticalInjuries.at(-1)).toMatchObject({ min: 151 });
  });

  it("GET /api/rules ignores a leftover critical-injuries.json with a warning", async () => {
    const root = await mkDir();
    const row = { min: 1, name: "Mine", description: "Mine." };
    await write(
      join(root, "common", "rules", "critical-injuries.json"),
      JSON.stringify({ entries: [row] }),
    );
    const [, body] = asJson(await (await serve(root))("/api/rules"));
    expect(body.criticalInjuries).toHaveLength(29);
    expect(
      body.criticalInjuries.map((c: { name: unknown }) => c.name),
    ).not.toContain("Mine");
    expect(body.warnings).toEqual([
      {
        path: "common/rules/critical-injuries.json",
        code: "unknownRulesFile",
        params: {},
      },
    ]);
  });

  it("GET /api/talents returns Official talents with an empty DATA_DIR", async () => {
    const r = await (await serve(await mkDir()))("/api/talents");
    expect(r.headers["cache-control"]).toBe("no-store");
    const [status, body] = asJson(r);
    expect(status).toBe(200);
    expect(body.warnings).toEqual([]);
    expect(body.talents.length).toBeGreaterThan(20);
    expect(body.talents.every((t: { isCustom: boolean }) => !t.isCustom)).toBe(
      true,
    );
    expect(body.talents.map((t: { id: string }) => t.id)).toContain("grit");
  });

  it("resolves [[skills:<id>]] against Official plus Custom Skills and warns on an unknown id", async () => {
    const root = await mkDir();
    const custom = {
      id: "knowledge-limbes",
      name: "Connaissance (Limbes)",
      characteristic: "intellect",
      description: "Les Limbes.",
    };
    await write(
      join(root, "common", "skills.json"),
      JSON.stringify({ entries: [custom] }),
    );
    const notes =
      "[[skills:melee-light]] [[skills:knowledge-limbes]] [[skills:nope]]";
    const guard = { ...JSON.parse(npcJson), notes };
    await write(
      join(root, "worlds", "w", "npcs", "guard.json"),
      JSON.stringify(guard),
    );
    const t = { id: "hb", tier: 1, activation: "passive", ranked: true };
    const text = { name: "HB", description: { en: "[[skills:nope]]" } };
    await write(
      join(root, "common", "talents.json"),
      JSON.stringify({ entries: [{ ...t, ...text }] }),
    );
    const get = await serve(root);
    const ref = { ref: "skills:nope" };
    expect(asJson(await get("/api/npcs"))[1].warnings).toEqual([
      {
        path: "worlds/w/npcs/guard.json",
        code: "unknownRule",
        params: ref,
      },
    ]);
    expect(asJson(await get("/api/talents"))[1].warnings).toEqual([
      { path: "common/talents.json", code: "unknownRule", params: ref },
    ]);
  });

  it("GET /api/talents merges Custom talents, drops Official ids, reflects disk edits", async () => {
    const root = await mkDir();
    const file = join(root, "common", "talents.json");
    const t = { tier: 1, activation: "passive", ranked: true };
    const body = (name: string, id = "hb") => [
      { ...t, id, name: { en: name }, description: "D" },
    ];
    await write(
      file,
      JSON.stringify({ entries: [...body("HB1"), ...body("Grit", "grit")] }),
    );
    const get = await serve(root);
    const [, first] = asJson(await get("/api/talents"));
    const ids = first.talents.map((x: { id: string }) => x.id);
    expect(ids).toContain("hb");
    expect(first.talents.find((x: { id: string }) => x.id === "hb")).toEqual({
      ...body("HB1")[0],
      isCustom: true,
    });
    expect(
      first.talents.find((x: { id: string }) => x.id === "grit").isCustom,
    ).toBe(false);
    expect(first.warnings).toEqual([
      {
        path: "common/talents.json",
        code: "duplicateTalentId",
        params: { field: "entries.1.id", id: "grit" },
      },
    ]);
    await write(file, JSON.stringify({ entries: body("HB2") }));
    const [, second] = asJson(await get("/api/talents"));
    const hb = second.talents.find((x: { id: string }) => x.id === "hb");
    expect(hb.name).toEqual({ en: "HB2" });
  });

  it("GET /api/talents warns on a Custom talent citing an unknown rule", async () => {
    const root = await mkDir();
    const t = { id: "hb", tier: 1, activation: "passive", ranked: true };
    const text = { name: "HB", description: { en: "[[states:nope]]" } };
    await write(
      join(root, "common", "talents.json"),
      JSON.stringify({ entries: [{ ...t, ...text }] }),
    );
    const get = await serve(root);
    const ref = {
      path: "common/talents.json",
      code: "unknownRule",
      params: { ref: "states:nope" },
    };
    expect(asJson(await get("/api/talents"))[1].warnings).toEqual([ref]);
  });

  it("GET /api/translations reports the missing Translations, like the CLI", async () => {
    const root = await mkDir();
    const t = { id: "hb", tier: 1, activation: "passive", ranked: true };
    const text = { name: { fr: "Cran", en: "HB" }, description: "Tenace" };
    await write(
      join(root, "common", "talents.json"),
      JSON.stringify({ entries: [{ ...t, ...text }] }),
    );
    const r = await (await serve(root))("/api/translations");
    expect(r.headers["cache-control"]).toBe("no-store");
    expect(asJson(r)).toEqual([
      200,
      {
        complete: false,
        coverage: [
          { resource: "talents", translated: 1, total: 2 },
          { resource: "rules", translated: 0, total: 0 },
          { resource: "skills", translated: 0, total: 0 },
          { resource: "npcs", translated: 0, total: 0 },
          { resource: "illustrations", translated: 0, total: 0 },
        ],
        missing: [
          {
            resource: "talents",
            file: "common/talents.json",
            name: "Cran",
            fields: [{ path: "hb.description", fr: "Tenace" }],
          },
        ],
      },
    ]);
  });

  it("GET /api/skills returns Official Skills, then the Custom ones", async () => {
    const root = await mkDir();
    const skill = {
      id: "knowledge-limbes",
      name: "Connaissance (Limbes)",
      characteristic: "intellect",
      description: "Les Limbes.",
    };
    await write(
      join(root, "common", "skills.json"),
      JSON.stringify({ entries: [skill] }),
    );
    const r = await (await serve(root))("/api/skills");
    expect(r.headers["cache-control"]).toBe("no-store");
    expect(asJson(r)).toEqual([
      200,
      { skills: [...OFFICIAL_SKILLS, skill], warnings: [] },
    ]);
  });

  it("GET /api/skills serves the Official Skills with an empty DATA_DIR", async () => {
    const r = await (await serve(await mkDir()))("/api/skills");
    expect(asJson(r)).toEqual([
      200,
      { skills: [...OFFICIAL_SKILLS], warnings: [] },
    ]);
  });

  it("GET /api/worlds lists every World with hasScenario, plus warnings", async () => {
    const root = await mkDir();
    await write(join(root, "worlds", "eldoria", "scenario.md"), "# Intro");
    await mkdir(join(root, "worlds", "frostholm", "npcs"), { recursive: true });
    await write(join(root, "worlds", "frostholm", "npcs", "bad.json"), "{");
    const r = await (await serve(root))("/api/worlds");
    expect(r.headers["cache-control"]).toBe("no-store");
    expect(asJson(r)).toEqual([
      200,
      {
        worlds: [
          { name: "eldoria", hasScenario: true },
          { name: "frostholm", hasScenario: false },
        ],
        warnings: [],
      },
    ]);
  });

  it("GET /api/worlds warns when worlds/ is not a folder", async () => {
    const root = await mkDir();
    await write(join(root, "worlds"), "not a folder");
    const r = await (await serve(root))("/api/worlds");
    expect(asJson(r)).toEqual([
      200,
      {
        worlds: [],
        warnings: [{ path: "worlds", code: "notADirectory", params: {} }],
      },
    ]);
  });

  it("returns each warning from one endpoint only", async () => {
    // worlds/ as a file is the only way to get a worlds/ warning, so the
    // World warnings come from a second DATA_DIR.
    const flat = await mkDir();
    await write(join(flat, "worlds"), "not a folder");
    for (const f of ["skills", "music", "illustrations", "talents", "rules/x"])
      await write(join(flat, "common", `${f}.json`), "{");
    const worlds = await mkDir();
    const talent = {
      id: "t",
      name: "T",
      description: "[[talents:nope]]",
      tier: 1,
      activation: "passive",
      ranked: false,
    };
    await write(
      join(worlds, "common", "talents.json"),
      JSON.stringify({ entries: [talent] }),
    );
    for (const f of ["npcs/bad", "music", "illustrations"])
      await write(join(worlds, "worlds", "a", `${f}.json`), "{");
    await write(
      join(worlds, "worlds", "a", "scenario.md"),
      "[[npcs:nobody]] [[illustrations:nope]]",
    );
    const urls = [
      "/api/worlds",
      "/api/skills",
      "/api/rules",
      "/api/talents",
      "/api/npcs",
      "/api/music",
      "/api/illustrations",
      "/api/worlds/a/scenario",
    ];
    const warned = new Set<string>();
    for (const root of [flat, worlds]) {
      const get = await serve(root);
      const owners = new Map<string, string[]>();
      for (const url of urls) {
        const r = await get(url);
        if (r.status !== 200) continue;
        for (const w of JSON.parse(r.body).warnings) {
          const key = JSON.stringify(w);
          owners.set(key, [...(owners.get(key) ?? []), url]);
          warned.add(url);
        }
      }
      expect([...owners].filter(([, by]) => by.length > 1)).toEqual([]);
    }
    expect([...warned].sort()).toEqual([...urls].sort());
  });

  it("every endpoint answers 503 with the same coded error when DATA_DIR is bad", async () => {
    const file = join(await mkDir(), "file");
    await write(file, "x");
    const cases = [
      [undefined, "dataDirNotConfigured"],
      [join(await mkDir(), "missing"), "dataDirMissing"],
      [file, "dataDirNotDirectory"],
    ] as const;
    for (const [dir, code] of cases) {
      const get = await serve(dir);
      for (const url of [
        "/api/worlds",
        "/api/rules",
        "/api/talents",
        "/api/npcs",
        "/api/music",
        "/api/translations",
        "/api/skills",
        "/api/worlds/eldoria/scenario",
      ]) {
        const r = await get(url);
        expect(r.headers["cache-control"]).toBe("no-store");
        expect(asJson(r)).toEqual([503, err(code)]);
      }
    }
  });

  it("GET /api/music returns 200 with tracks, warnings, and JSON no-store headers", async () => {
    const root = await mkDir();
    const id = "dQw4w9WgXcQ";
    const t = (title: string) => ({ title, url: `https://youtu.be/${id}` });
    await write(
      join(root, "common", "music.json"),
      JSON.stringify({ entries: [t("Tavern")] }),
    );
    await write(
      join(root, "worlds", "eldoria", "music.json"),
      JSON.stringify({ entries: [t("Boss"), { title: "Bad", url: "nope" }] }),
    );
    const r = await (await serve(root))("/api/music");
    expect(r.status).toBe(200);
    expect(r.headers["cache-control"]).toBe("no-store");
    expect(r.headers["content-type"]).toBe("application/json; charset=utf-8");
    const d = JSON.parse(r.body);
    expect(d.tracks).toEqual([
      { id: `/${id}`, title: "Tavern", videoId: id, world: null },
      { id: `eldoria/${id}`, title: "Boss", videoId: id, world: "eldoria" },
    ]);
    expect(d.warnings).toMatchObject([
      { path: "worlds/eldoria/music.json", params: { field: "entries.1.url" } },
    ]);
  });

  it("GET /api/music reflects disk edits without restart", async () => {
    const root = await mkDir();
    const file = join(root, "common", "music.json");
    const put = (title: string) =>
      write(
        file,
        JSON.stringify({
          entries: [{ title, url: "https://youtu.be/dQw4w9WgXcQ" }],
        }),
      );
    await put("T1");
    const get = await serve(root);
    expect(asJson(await get("/api/music"))[1].tracks[0].title).toBe("T1");
    await put("T2");
    expect(asJson(await get("/api/music"))[1].tracks[0].title).toBe("T2");
  });

  it("POST /api/music returns 405 with Allow: GET", async () => {
    const r = await (await serve(await mkDir()))("/api/music", "POST");
    expect(r.headers.allow).toBe("GET");
    expect(asJson(r)).toEqual([405, err("methodNotAllowed")]);
  });

  it("rejects non-GET methods with 405 and Allow: GET", async () => {
    const r = await (await serve(await mkDir()))("/api/worlds", "POST");
    expect(r.headers.allow).toBe("GET");
    expect(asJson(r)).toEqual([405, err("methodNotAllowed")]);
  });

  it("returns 404 JSON for unknown routes", async () => {
    const r = await (await serve(await mkDir()))("/api/unknown");
    expect(asJson(r)).toEqual([404, err("notFound")]);
  });

  it("answers 404 for the removed GET /api/data", async () => {
    const r = await (await serve(await mkDir()))("/api/data");
    expect(asJson(r)).toEqual([404, err("notFound")]);
  });

  it("GET /api/worlds/:world/scenario returns the envelope", async () => {
    const root = await mkDir();
    await write(
      join(root, "worlds", "iron vale", "scenario.md"),
      "# Session 1\nHi",
    );
    const r = await (await serve(root))("/api/worlds/iron%20vale/scenario");
    expect(r.status).toBe(200);
    expect(r.headers["content-type"]).toBe("application/json; charset=utf-8");
    expect(r.headers["cache-control"]).toBe("no-store");
    expect(JSON.parse(r.body)).toEqual({
      scenario: { markdown: "# Session 1\nHi" },
      warnings: [],
    });
  });

  it("GET /api/worlds/:world/scenario warns on each unresolved npcs reference, own World only", async () => {
    const root = await mkDir();
    await write(join(root, "worlds", "a", "npcs", "guard.json"), npcJson);
    await write(join(root, "worlds", "b", "npcs", "ghost.json"), npcJson);
    await write(
      join(root, "worlds", "a", "scenario.md"),
      "[[npcs:guard]] [[npcs:Guard|the guard]] [[npcs:ghost]] [[npcs:ghost]] [[npcs:nobody|X]] [[talents:nope]]",
    );
    const r = await (await serve(root))("/api/worlds/a/scenario");
    const path = "worlds/a/scenario.md";
    expect(JSON.parse(r.body).warnings).toEqual([
      { path, code: "unknownNpcReference", params: { ref: "npcs:ghost" } },
      { path, code: "unknownNpcReference", params: { ref: "npcs:nobody" } },
    ]);
  });

  it("GET /api/worlds/:world/scenario reads References as Markdown: none in a code span, one in a table", async () => {
    const root = await mkDir();
    await write(
      join(root, "worlds", "a", "scenario.md"),
      "`[[npcs:quoted]]`\n\n| PNJ |\n| --- |\n| [[npcs:nobody\\|X]] |",
    );
    const r = await (await serve(root))("/api/worlds/a/scenario");
    const path = "worlds/a/scenario.md";
    expect(JSON.parse(r.body).warnings).toEqual([
      { path, code: "unknownNpcReference", params: { ref: "npcs:nobody" } },
    ]);
  });

  it("GET /api/worlds/:world/scenario warns on unresolved illustrations references only", async () => {
    const root = await mkDir();
    const entry = (id: string, file: string) => ({
      id,
      file,
      title: "T",
      category: "map",
    });
    await write(join(root, "common", "images", "a.png"), "x");
    await write(join(root, "worlds", "b", "images", "b.png"), "x");
    await write(join(root, "worlds", "b", "images", "d.png"), "x");
    await write(
      join(root, "common", "illustrations.json"),
      JSON.stringify({
        entries: [
          entry("common-map", "a.png"),
          entry("twin", "a.png"),
          entry("gone", "missing.png"),
          { id: "BAD-ID", file: "a.png" },
        ],
      }),
    );
    await write(
      join(root, "worlds", "b", "illustrations.json"),
      JSON.stringify({
        entries: [entry("b-map", "b.png"), entry("twin", "d.png")],
      }),
    );
    await write(
      join(root, "worlds", "a", "scenario.md"),
      "[[illustrations:common-map]] [[illustrations:B-Map|x]] [[illustrations:twin]] [[illustrations:gone]] [[illustrations:bad-id]] [[illustrations:nope]] [[illustrations:nope]]",
    );
    const r = await (await serve(root))("/api/worlds/a/scenario");
    const path = "worlds/a/scenario.md";
    const code = "unknownIllustrationReference";
    expect(JSON.parse(r.body).warnings).toEqual(
      ["twin", "gone", "bad-id", "nope"].map((id) => ({
        path,
        code,
        params: { ref: `illustrations:${id}` },
      })),
    );
  });

  it("GET /api/worlds/:world/scenario returns 404 when missing, dir or outside worlds/", async () => {
    const root = await mkDir();
    await mkdir(join(root, "worlds", "empty"), { recursive: true });
    await mkdir(join(root, "worlds", "dir", "scenario.md"), {
      recursive: true,
    });
    await write(join(root, "flat", "scenario.md"), "# Old layout");
    const get = await serve(root);
    for (const w of ["missing", "empty", "dir", "flat"]) {
      expect(asJson(await get(`/api/worlds/${w}/scenario`))).toEqual([
        404,
        err("notFound"),
      ]);
    }
  });

  it("rejects traversal and invalid segments without leaking files", async () => {
    const parent = await mkDir();
    const root = join(parent, "data");
    await write(join(parent, "scenario.md"), "SECRET");
    await write(join(root, "worlds", ".hidden", "scenario.md"), "SECRET");
    await write(join(root, "worlds", "a", "b", "scenario.md"), "SECRET");
    const get = await serve(root);
    for (const seg of ".. %2e%2e a%2fb a%5cb .hidden a%00b %ZZ ".split(" ")) {
      const r = await get(`/api/worlds/${seg}/scenario`);
      expect(asJson(r)).toEqual([400, err("invalidPath")]);
      expect(r.body).not.toContain("SECRET");
    }
  });

  it("rejects scenario.md symlink outside DATA_DIR with 403", async () => {
    const outside = join(await mkDir(), "secret.md");
    await writeFile(outside, "TOP-SECRET");
    const root = await mkDir();
    await mkdir(join(root, "worlds", "escape"), { recursive: true });
    await symlink(outside, join(root, "worlds", "escape", "scenario.md"));
    const r = await (await serve(root))("/api/worlds/escape/scenario");
    expect(asJson(r)).toEqual([403, err("forbidden")]);
    expect(r.body).not.toContain("TOP-SECRET");
  });

  it("streams nested images with exact bytes and headers", async () => {
    const root = await mkDir();
    const cases =
      "a.png:png b.PNG:png c.jpg:jpeg d.jpeg:jpeg e.webp:webp f.gif:gif g.avif:avif"
        .split(" ")
        .map((c) => c.split(":") as [string, string]);
    const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0xff]);
    const images = join(root, "worlds", "iron vale", "images");
    for (const [n] of cases) await write(join(images, "pnj", "a b", n), bytes);
    await write(join(images, "top.png"), bytes);
    const get = await serve(root);
    const urls = cases.map(([n, sub]) => [`pnj/a%20b/${n}`, sub]);
    for (const [p, sub] of [...urls, ["top.png", "png"]]) {
      const r = await get(`/api/worlds/iron%20vale/images/${p}`);
      expect(r.status).toBe(200);
      expect(r.headers).toMatchObject({
        "content-type": `image/${sub}`,
        "x-content-type-options": "nosniff",
        "cache-control": "no-cache",
      });
      expect(r.headers.etag).toBeTruthy();
      expect(r.headers["last-modified"]).toBeTruthy();
      expect(r.buf.equals(bytes)).toBe(true);
    }
  });

  it("answers a conditional image request with 304 and a changed file with a new ETag", async () => {
    const root = await mkDir();
    const file = join(root, "common", "images", "a.png");
    await write(file, "one");
    const get = await serve(root);
    const url = "/api/common/images/a.png";
    const first = await get(url);
    const etag = String(first.headers.etag);
    const lastModified = String(first.headers["last-modified"]);

    const byEtag = await get(url, "GET", { "If-None-Match": etag });
    expect([byEtag.status, byEtag.buf.length]).toEqual([304, 0]);
    expect(byEtag.headers.etag).toBe(etag);
    expect(byEtag.headers["x-content-type-options"]).toBe("nosniff");
    const bySince = await get(url, "GET", {
      "If-Modified-Since": lastModified,
    });
    expect([bySince.status, bySince.buf.length]).toEqual([304, 0]);

    await write(file, "longer content");
    const changed = await get(url, "GET", { "If-None-Match": etag });
    expect(changed.status).toBe(200);
    expect(changed.headers.etag).not.toBe(etag);
    expect(changed.body).toBe("longer content");
  });

  it("no longer serves the old assets/ route", async () => {
    const root = await mkDir();
    await write(join(root, "worlds", "w", "assets", "a.png"), "png");
    await write(join(root, "worlds", "w", "images", "a.png"), "png");
    const r = await (await serve(root))("/api/worlds/w/assets/a.png");
    expect(asJson(r)).toEqual([404, err("notFound")]);
  });

  it("rejects non-allowlisted image extensions with 415", async () => {
    const root = await mkDir();
    const names = ["x.svg", "note.txt", "page.html", "sub/x.svg"];
    for (const n of names)
      await write(join(root, "worlds", "w", "images", n), "SECRET");
    const get = await serve(root);
    for (const n of names) {
      const r = await get(`/api/worlds/w/images/${n}`);
      expect(asJson(r)).toEqual([415, err("unsupportedMediaType")]);
      expect(r.body).not.toContain("SECRET");
    }
  });

  it("returns 404 when the image, its folder or its World is missing", async () => {
    const root = await mkDir();
    await mkdir(join(root, "worlds", "w", "images"), { recursive: true });
    const get = await serve(root);
    const paths = [
      "w/images/missing.png",
      "w/images/no/a.png",
      "ghost/images/a.png",
    ];
    for (const p of paths) {
      expect(asJson(await get(`/api/worlds/${p}`))).toEqual([
        404,
        err("notFound"),
      ]);
    }
  });

  it("rejects image traversal with 400 and symlink escape with 403", async () => {
    const parent = await mkDir();
    const root = join(parent, "data");
    const outside = join(parent, "secret.png");
    await write(outside, "SECRET");
    await write(join(root, "worlds", "w", "secret.png"), "SECRET");
    const images = join(root, "worlds", "w", "images");
    await mkdir(join(images, "sub"), { recursive: true });
    await symlink(outside, join(images, "link.png"));
    await symlink(outside, join(images, "sub", "link.png"));
    await symlink(parent, join(images, "out"));
    const get = await serve(root);
    const bad = [
      "../images/secret.png",
      "%2e%2e/images/secret.png",
      "w/images/..",
      "w/images/%2e%2e",
      "w/images/..%2fsecret.png",
      "w/images/a%5cb.png",
      "w/images/../secret.png",
      "w/images/sub/../../secret.png",
      "w/images/sub/%2e%2e/x.png",
      "w/images/sub//x.png",
      "w/images/.hidden/x.png",
    ];
    for (const p of bad) {
      const r = await get(`/api/worlds/${p}`);
      expect([p, ...asJson(r)]).toEqual([p, 400, err("invalidPath")]);
      expect(r.body).not.toContain("SECRET");
    }
    for (const p of ["link.png", "sub/link.png", "out/secret.png"]) {
      const esc = await get(`/api/worlds/w/images/${p}`);
      expect([p, ...asJson(esc)]).toEqual([p, 403, err("forbidden")]);
      expect(esc.body).not.toContain("SECRET");
    }
  });
  it("serves Common images like World images", async () => {
    const root = await mkDir();
    const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0xff]);
    await write(join(root, "common", "images", "maps", "a b.png"), bytes);
    const get = await serve(root);
    const r = await get("/api/common/images/maps/a%20b.png");
    expect(r.status).toBe(200);
    expect(r.headers).toMatchObject({
      "content-type": "image/png",
      "x-content-type-options": "nosniff",
    });
    expect(r.buf.equals(bytes)).toBe(true);
    expect(asJson(await get("/api/common/images/maps/missing.png"))).toEqual([
      404,
      err("notFound"),
    ]);
    expect(asJson(await get("/api/common/images/maps/a.txt"))).toEqual([
      415,
      err("unsupportedMediaType"),
    ]);
  });

  it("rejects Common image traversal with 400 and symlink escape with 403", async () => {
    const parent = await mkDir();
    const root = join(parent, "data");
    const outside = join(parent, "secret.png");
    await write(outside, "SECRET");
    await write(join(root, "common", "secret.png"), "SECRET");
    const images = join(root, "common", "images");
    await mkdir(images, { recursive: true });
    await symlink(outside, join(images, "link.png"));
    await symlink(parent, join(images, "out"));
    const get = await serve(root);
    const bad = [
      "../secret.png",
      "%2e%2e/secret.png",
      "..%2fsecret.png",
      "a%5cb.png",
      "sub/../../secret.png",
      "sub//x.png",
      ".hidden/x.png",
    ];
    for (const p of bad) {
      const r = await get(`/api/common/images/${p}`);
      expect([p, ...asJson(r)]).toEqual([p, 400, err("invalidPath")]);
      expect(r.body).not.toContain("SECRET");
    }
    for (const p of ["link.png", "out/secret.png"]) {
      const r = await get(`/api/common/images/${p}`);
      expect([p, ...asJson(r)]).toEqual([p, 403, err("forbidden")]);
      expect(r.body).not.toContain("SECRET");
    }
  });

  it("GET /api/illustrations lists valid Illustrations with server-built urls", async () => {
    const root = await mkDir();
    const entry = (id: string, file: string, title: unknown) => ({
      id,
      file,
      title,
      category: "map",
    });
    await write(join(root, "common", "images", "a.png"), "x");
    await write(
      join(root, "common", "illustrations.json"),
      JSON.stringify({
        entries: [
          entry("common-map", "a.png", "Carte"),
          entry("ghost", "gone.png", "Absente"),
        ],
      }),
    );
    await write(
      join(root, "worlds", "iron vale", "images", "m s", "b é.png"),
      "x",
    );
    await write(
      join(root, "worlds", "iron vale", "illustrations.json"),
      JSON.stringify({
        entries: [entry("world-map", "m s/b é.png", { fr: "Un", en: "One" })],
      }),
    );
    const get = await serve(root);
    const [status, body] = asJson(await get("/api/illustrations"));
    expect(status).toBe(200);
    expect(body).toEqual({
      illustrations: [
        {
          id: "common-map",
          world: null,
          url: "/api/common/images/a.png",
          title: "Carte",
          category: "map",
        },
        {
          id: "world-map",
          world: "iron vale",
          url: "/api/worlds/iron%20vale/images/m%20s/b%20%C3%A9.png",
          title: { fr: "Un", en: "One" },
          category: "map",
        },
      ],
      warnings: [
        {
          path: "common/illustrations.json",
          code: "illustrationFileMissing",
          params: { field: "entries.1.file", file: "gone.png" },
        },
      ],
    });
    const served = await get(body.illustrations[1].url);
    expect(served.status).toBe(200);
  });

  it("keeps duplicate ids listed with a warning on each, and no file name leaks", async () => {
    const root = await mkDir();
    const dup = {
      id: "same",
      file: "secret-name.png",
      title: "T",
      category: "lore",
    };
    for (const dir of ["common", "worlds/w"]) {
      await write(join(root, dir, "images", "secret-name.png"), "x");
      await write(
        join(root, dir, "illustrations.json"),
        JSON.stringify({ entries: [dup] }),
      );
    }
    const [status, body] = asJson(
      await (
        await serve(root)
      )("/api/illustrations"),
    );
    expect(status).toBe(200);
    expect(body.illustrations.map((i: { id: string }) => i.id)).toEqual([
      "same",
      "same",
    ]);
    expect(body.warnings.map((w: { code: string }) => w.code)).toEqual([
      "duplicateIllustrationId",
      "duplicateIllustrationId",
    ]);
    expect(JSON.stringify(body.illustrations[0])).not.toContain('"file"');
  });

  it("GET /api/illustrations is empty without catalogs and 503 without DATA_DIR", async () => {
    const root = await mkDir();
    await mkdir(join(root, "common"), { recursive: true });
    expect(asJson(await (await serve(root))("/api/illustrations"))).toEqual([
      200,
      { illustrations: [], warnings: [] },
    ]);
    expect(asJson(await (await serve())("/api/illustrations"))).toEqual([
      503,
      err("dataDirNotConfigured"),
    ]);
  });
});
