/**
 * The only way the web app reaches the API: openapi-fetch over the types of
 * `openapi.json` (ADR 0006). Bodies come back as text, for zod to parse.
 */
import type {
  IllustrationEntry,
  Npc,
  RuleEntry,
  SkillEntry,
  Talent,
  TrackList,
} from "@dm-display/shared";
import { IMAGE_TYPES } from "@dm-display/shared";
import createClient from "openapi-fetch";
import type { Fetch } from "../utils/apiResponse";
import type { paths } from "./schema";

/** A path of the contract whose GET takes no path parameter: a read view. */
export type ViewPath = {
  [P in keyof paths]: paths[P]["get"] extends { parameters: { path?: never } }
    ? P
    : never;
}[keyof paths];

// Absolute, as `Request` requires outside a browser.
const client = createClient<paths>({ baseUrl: globalThis.location.origin });

/**
 * openapi-fetch's `fetch` over ours, which takes a same-origin URL. It gets
 * the load's own `signal`, not the one `Request` derives from it.
 */
const through = (fetchFn: Fetch, signal: AbortSignal) => (request: Request) => {
  const { pathname, search } = new URL(request.url);
  return fetchFn(pathname + search, { cache: "no-store", signal });
};

const options = (fetchFn: Fetch, signal: AbortSignal) => ({
  parseAs: "text" as const,
  fetch: through(fetchFn, signal),
});

export const getView = (path: ViewPath, fetchFn: Fetch, signal: AbortSignal) =>
  client.GET(path, options(fetchFn, signal));

export const getScenario = (
  world: string,
  fetchFn: Fetch,
  signal: AbortSignal,
) =>
  client.GET("/api/worlds/{world}/scenario", {
    ...options(fetchFn, signal),
    params: { path: { world } },
  });

/** openapi-fetch's `fetch` for a write, over ours. A write is never aborted. */
const sending = (fetchFn: Fetch) => async (request: Request) => {
  const { pathname, search } = new URL(request.url);
  return fetchFn(pathname + search, {
    method: request.method,
    headers: request.headers,
    body: await request.text(),
  });
};

export const getTalent = (id: string, fetchFn: Fetch, signal: AbortSignal) =>
  client.GET("/api/talents/{id}", {
    ...options(fetchFn, signal),
    params: { path: { id } },
  });

/** The server picks the id. */
export const createTalent = (body: Omit<Talent, "id">, fetchFn: Fetch) =>
  client.POST("/api/talents", {
    parseAs: "text",
    fetch: sending(fetchFn),
    body,
  });

/** `etag` is the one the talent was opened with: a changed one answers 412. */
export const replaceTalent = (body: Talent, etag: string, fetchFn: Fetch) =>
  client.PUT("/api/talents/{id}", {
    parseAs: "text",
    fetch: sending(fetchFn),
    params: { path: { id: body.id }, header: { "If-Match": etag } },
    body,
  });

/** Like the PUT, only over the version the talent was opened with. */
export const deleteTalent = (id: string, etag: string, fetchFn: Fetch) =>
  client.DELETE("/api/talents/{id}", {
    parseAs: "text",
    fetch: sending(fetchFn),
    params: { path: { id }, header: { "If-Match": etag } },
  });

/** One NPC of a World, by its file's name without `.json`. */
export type NpcKey = { world: string; stem: string };

/** The NPC's read-model id, `<world>/<stem>`. */
export const npcId = ({ world, stem }: NpcKey) => `${world}/${stem}`;

export function parseNpcId(id: string): NpcKey {
  const [world = "", stem = ""] = id.split("/");
  return { world, stem };
}

/** The NPC a creation answered in `Location`, null without one. */
export function createdNpc(response: Response): NpcKey | null {
  const [, world, stem] =
    response.headers
      .get("Location")
      ?.match(/\/worlds\/([^/]+)\/npcs\/([^/]+)$/) ?? [];
  return world && stem
    ? { world: decodeURIComponent(world), stem: decodeURIComponent(stem) }
    : null;
}

export const getNpc = (path: NpcKey, fetchFn: Fetch, signal: AbortSignal) =>
  client.GET("/api/worlds/{world}/npcs/{stem}", {
    ...options(fetchFn, signal),
    params: { path },
  });

/** The server picks the stem, and answers it in `Location`. */
export const createNpc = (world: string, body: Npc, fetchFn: Fetch) =>
  client.POST("/api/worlds/{world}/npcs", {
    parseAs: "text",
    fetch: sending(fetchFn),
    params: { path: { world } },
    body,
  });

export const replaceNpc = (
  path: NpcKey,
  body: Npc,
  etag: string,
  fetchFn: Fetch,
) =>
  client.PUT("/api/worlds/{world}/npcs/{stem}", {
    parseAs: "text",
    fetch: sending(fetchFn),
    params: { path, header: { "If-Match": etag } },
    body,
  });

export const deleteNpc = (path: NpcKey, etag: string, fetchFn: Fetch) =>
  client.DELETE("/api/worlds/{world}/npcs/{stem}", {
    parseAs: "text",
    fetch: sending(fetchFn),
    params: { path, header: { "If-Match": etag } },
  });

/** The version of a file that does not exist: writing over it creates it. */
export const NO_FILE = "*";

/** `etag` is the one the Scenario was opened with, or `NO_FILE`. */
export const replaceScenario = (
  world: string,
  body: { markdown: string },
  etag: string,
  fetchFn: Fetch,
) =>
  client.PUT("/api/worlds/{world}/scenario", {
    parseAs: "text",
    fetch: sending(fetchFn),
    params: {
      path: { world },
      header:
        etag === NO_FILE ? { "If-None-Match": NO_FILE } : { "If-Match": etag },
    },
    body,
  });

/** The track list of Common (`world` null) or of a World. */
export const getTrackList = (
  world: string | null,
  fetchFn: Fetch,
  signal: AbortSignal,
) =>
  world === null
    ? client.GET("/api/common/music", options(fetchFn, signal))
    : client.GET("/api/worlds/{world}/music", {
        ...options(fetchFn, signal),
        params: { path: { world } },
      });

/** `etag` is the one the list was read with, or `NO_FILE`. */
export const replaceTrackList = (
  world: string | null,
  body: TrackList,
  etag: string,
  fetchFn: Fetch,
) => {
  const header =
    etag === NO_FILE
      ? ({ "If-None-Match": NO_FILE } as const)
      : { "If-Match": etag };
  const request = {
    parseAs: "text" as const,
    fetch: sending(fetchFn),
    body,
  };
  return world === null
    ? client.PUT("/api/common/music", { ...request, params: { header } })
    : client.PUT("/api/worlds/{world}/music", {
        ...request,
        params: { path: { world }, header },
      });
};

/** The Rules the GM writes, named as their API paths. */
export type RuleKind = "states" | "qualities" | "skills";

export const getRule = (
  kind: RuleKind,
  id: string,
  fetchFn: Fetch,
  signal: AbortSignal,
) =>
  client.GET(`/api/${kind}/{id}`, {
    ...options(fetchFn, signal),
    params: { path: { id } },
  });

const writing = (fetchFn: Fetch) => ({
  parseAs: "text" as const,
  fetch: sending(fetchFn),
});

/** The server picks the id of a new state or quality. */
export const createRuleEntry = (
  kind: Exclude<RuleKind, "skills">,
  body: Omit<RuleEntry, "id">,
  fetchFn: Fetch,
) => client.POST(`/api/${kind}`, { ...writing(fetchFn), body });

export const createSkill = (body: Omit<SkillEntry, "id">, fetchFn: Fetch) =>
  client.POST("/api/skills", { ...writing(fetchFn), body });

export const replaceRuleEntry = (
  kind: Exclude<RuleKind, "skills">,
  body: RuleEntry,
  etag: string,
  fetchFn: Fetch,
) =>
  client.PUT(`/api/${kind}/{id}`, {
    ...writing(fetchFn),
    params: { path: { id: body.id }, header: { "If-Match": etag } },
    body,
  });

export const replaceSkill = (body: SkillEntry, etag: string, fetchFn: Fetch) =>
  client.PUT("/api/skills/{id}", {
    ...writing(fetchFn),
    params: { path: { id: body.id }, header: { "If-Match": etag } },
    body,
  });

export const deleteRule = (
  kind: RuleKind,
  id: string,
  etag: string,
  fetchFn: Fetch,
) =>
  client.DELETE(`/api/${kind}/{id}`, {
    ...writing(fetchFn),
    params: { path: { id }, header: { "If-Match": etag } },
  });

/** Which of two entries with one id: the one of `world`, null for Common. */
const scopedEntry = (id: string, world: string | null) => ({
  path: { id },
  query: { currentWorld: world ?? "" },
});

export const getIllustration = (
  id: string,
  world: string | null,
  fetchFn: Fetch,
  signal: AbortSignal,
) =>
  client.GET("/api/illustrations/{id}", {
    ...options(fetchFn, signal),
    params: scopedEntry(id, world),
  });

/** An Illustration as written; `world: null` is Common. */
export type IllustrationBody = IllustrationEntry & { world: string | null };

export const createIllustration = (
  body: Omit<IllustrationBody, "id">,
  fetchFn: Fetch,
) => client.POST("/api/illustrations", { ...writing(fetchFn), body });

export const replaceIllustration = (
  body: IllustrationBody,
  currentWorld: string | null,
  etag: string,
  fetchFn: Fetch,
) =>
  client.PUT("/api/illustrations/{id}", {
    ...writing(fetchFn),
    params: {
      ...scopedEntry(body.id, currentWorld),
      header: { "If-Match": etag },
    },
    body,
  });

export const deleteIllustration = (
  id: string,
  world: string | null,
  etag: string,
  fetchFn: Fetch,
) =>
  client.DELETE("/api/illustrations/{id}", {
    ...writing(fetchFn),
    params: { ...scopedEntry(id, world), header: { "If-Match": etag } },
  });

/**
 * openapi-fetch's `fetch` for raw bytes: `file` goes to ours as it is, which
 * a `Request` body would copy or, outside a browser, stringify.
 */
const sendingFile = (fetchFn: Fetch, file: File) => (request: Request) => {
  const { pathname, search } = new URL(request.url);
  return fetchFn(pathname + search, {
    method: request.method,
    headers: request.headers,
    body: file,
  });
};

/** The `Content-Type` of an image; a browser may not know AVIF's. */
function imageType(file: File) {
  const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  return file.type || IMAGE_TYPES[ext] || "application/octet-stream";
}

/**
 * Creates an image under `folder` of a World's `images/`, or of Common's when
 * `world` is null. The server names it after the file, and answers its path.
 */
export function uploadImage(
  world: string | null,
  folder: string,
  file: File,
  fetchFn: Fetch,
) {
  const init = {
    parseAs: "text" as const,
    fetch: sendingFile(fetchFn, file),
    headers: { "Content-Type": imageType(file) },
    // The contract types the bytes as a string; `sendingFile` sends them.
    body: "",
    bodySerializer: () => undefined,
  };
  const query = { name: file.name };
  return world === null
    ? client.POST("/api/common/images/{path}", {
        ...init,
        params: { path: { path: folder }, query },
      })
    : client.POST("/api/worlds/{world}/images/{path}", {
        ...init,
        params: { path: { world, path: folder }, query },
      });
}

const enc = encodeURIComponent;

/** The URL of an image under a World's `images/`; `path` may hold `/`. */
export function worldImageUrl(world: string, path: string): string {
  const route: keyof paths = "/api/worlds/{world}/images/{path}";
  // By hand: the client's path serializer would encode the `/` of `path`.
  return route
    .replace("{world}", () => enc(world))
    .replace("{path}", () => path.split("/").map(enc).join("/"));
}

/** The URL of an image under Common's `images/`; `path` may hold `/`. */
export function commonImageUrl(path: string): string {
  const route: keyof paths = "/api/common/images/{path}";
  return route.replace("{path}", () => path.split("/").map(enc).join("/"));
}
