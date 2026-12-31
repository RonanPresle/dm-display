/**
 * The only way the web app reaches the API: openapi-fetch over the types of
 * `openapi.json` (ADR 0006). Bodies come back as text, for zod to parse.
 */
import type { RuleEntry, SkillEntry, Talent } from "@dm-display/shared";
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

const enc = encodeURIComponent;

/** The URL of an image under a World's `images/`; `path` may hold `/`. */
export function worldImageUrl(world: string, path: string): string {
  const route: keyof paths = "/api/worlds/{world}/images/{path}";
  // By hand: the client's path serializer would encode the `/` of `path`.
  return route
    .replace("{world}", () => enc(world))
    .replace("{path}", () => path.split("/").map(enc).join("/"));
}
