/** How the Scenario editor reads and writes a World's `scenario.md`. */
import {
  apiScenarioResponseSchema,
  type ApiScenarioResponse,
} from "@dm-display/shared";
import { getScenario, NO_FILE, replaceScenario } from "../api/client";
import type { EntryAccess } from "../hooks/useEntryEditor";
import type { ApiReply } from "./apiResponse";

export type ScenarioDraft = ApiScenarioResponse["scenario"];

const scenarioReply = apiScenarioResponseSchema.transform(
  ({ scenario, warnings }) => ({ entry: scenario, warnings }),
);

/** A bare response naming "no file" as the version. */
const noFile = (status: number) =>
  new Response(null, { status, headers: { ETag: NO_FILE } });

/** A World without `scenario.md` opens on an empty text, to be created. */
const orBlank = (reply: ApiReply): ApiReply =>
  reply.response.status === 404
    ? {
        data: JSON.stringify({ scenario: { markdown: "" }, warnings: [] }),
        response: noFile(200),
      }
    : reply;

/**
 * A file deleted since it was opened answers 412 with no `ETag`: its current
 * version is then "no file", so that overwriting creates it again.
 */
const orGone = (reply: ApiReply): ApiReply =>
  reply.response.status === 412 && !reply.response.headers.has("ETag")
    ? { ...reply, response: noFile(412) }
    : reply;

/** `newText` is what a Scenario still to be created starts from. */
export const scenarioAccess = (
  world: string,
  newText: string,
): EntryAccess<ScenarioDraft, ScenarioDraft> => ({
  load: async (fetchFn, signal) =>
    orBlank(await getScenario(world, fetchFn, signal)),
  replace: async (draft, _, etag, fetchFn) =>
    orGone(await replaceScenario(world, draft, etag, fetchFn)),
  // The API has no DELETE, and the editor offers none.
  remove: () => Promise.reject(new Error("A Scenario is not deleted")),
  schema: scenarioReply,
  toDraft: ({ markdown }) => ({ markdown: markdown.replace(/\r\n?/g, "\n") }),
  // A file written since the Page found none opens as it is.
  prefill: (etag) => (etag === NO_FILE ? { markdown: newText } : null),
});
