/** How the Scenario editor reads and writes a World's `scenario.md`. */
import {
  apiScenarioResponseSchema,
  type ApiScenarioResponse,
} from "@dm-display/shared";
import { getScenario, replaceScenario } from "../api/client";
import type { EntryAccess, EntryBody } from "../hooks/useEntryEditor";
import {
  fileOutcomeOf,
  isRefusedAs,
  NO_FILE,
  outcomeOf,
  type Outcome,
} from "./apiResponse";

export type ScenarioDraft = ApiScenarioResponse["scenario"];

const REPLY = apiScenarioResponseSchema.transform(({ scenario, warnings }) => ({
  entry: scenario,
  warnings,
}));
const scenarioRead = outcomeOf(REPLY);
const scenarioWritten = fileOutcomeOf(REPLY);

/** A World without `scenario.md` opens on an empty text, to be created. */
const BLANK: Outcome<EntryBody<ScenarioDraft>> = {
  ok: true,
  data: { entry: { markdown: "" }, warnings: [] },
  etag: NO_FILE,
};

/** `newText` is what a Scenario still to be created starts from. */
export const scenarioAccess = (
  world: string,
  newText: string,
): EntryAccess<ScenarioDraft, ScenarioDraft> => ({
  load: async (fetchFn, signal) => {
    const read = await scenarioRead(getScenario(world, fetchFn, signal));
    return isRefusedAs(read, "notFound") ? BLANK : read;
  },
  replace: (draft, _, etag, fetchFn) =>
    scenarioWritten(replaceScenario(world, draft, etag, fetchFn)),
  // The API has no DELETE, and the editor offers none.
  remove: null,
  toDraft: ({ markdown }) => ({ markdown: markdown.replace(/\r\n?/g, "\n") }),
  // A file written since the Page found none opens as it is.
  prefill: (etag) => (etag === NO_FILE ? { markdown: newText } : null),
});
