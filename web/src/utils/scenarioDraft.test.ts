import { describe, expect, it } from "vitest";
import { fakeApi } from "../test/fakeApi";
import { readReply, readWriteReply, type Fetch } from "./apiResponse";
import { scenarioAccess } from "./scenarioDraft";

const URL = "/api/worlds/eldoria/scenario";
const access = scenarioAccess("eldoria", "");
const signal = new AbortController().signal;
const GONE = { error: { code: "preconditionFailed", params: {} } };

/** The preconditions of each write sent through `fetch`. */
function preconditions(fetch: Fetch) {
  const sent: (string | null)[][] = [];
  const recording: Fetch = (url, init) => {
    const headers = new Headers(init.headers);
    sent.push([headers.get("If-Match"), headers.get("If-None-Match")]);
    return fetch(url, init);
  };
  return { sent, fetch: recording };
}

describe("scenarioAccess", () => {
  it("opens a Scenario that has no file as an empty one, to be created", async () => {
    const api = fakeApi();
    api.fail(URL, "notFound", 404);
    const reply = await access.load(api.fetch, signal);
    expect(reply.response.headers.get("ETag")).toBe("*");
    expect(readReply(reply, access.schema)).toMatchObject({
      ok: true,
      data: { entry: { markdown: "" } },
    });
  });

  it("gives a file gone since it was opened a version to overwrite", async () => {
    const api = fakeApi();
    api.serve(`PUT ${URL}`, GONE, 412);
    const { sent, fetch } = preconditions(api.fetch);
    const draft = { markdown: "# Mine" };
    const reply = await access.replace(draft, draft, '"v1"', fetch);
    const written = readWriteReply(reply, access.schema);
    expect(written).toMatchObject({ refusal: { etag: "*" } });
    await access.replace(draft, draft, "*", fetch);
    expect(sent).toEqual([
      ['"v1"', null],
      [null, "*"],
    ]);
  });

  it("edits the text with LF line endings, as the textarea holds it", () => {
    expect(access.toDraft({ markdown: "a\r\nb\n" })).toEqual({
      markdown: "a\nb\n",
    });
  });
});
