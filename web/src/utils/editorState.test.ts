import { describe, expect, it } from "vitest";
import { readWriteReply, type Refusal } from "./apiResponse";
import {
  editorReducer,
  isDirty,
  issuesOn,
  staleEtag,
  type EditorState,
} from "./editorState";

type Draft = { name: string; text: string };
type State = EditorState<string, Draft>;

const loading: State = { kind: "loading" };
const opened = editorReducer(loading, {
  type: "opened",
  entry: "grit",
  draft: { name: "Cran", text: "T" },
  etag: '"a"',
});
const changed = editorReducer(opened, {
  type: "changed",
  change: { name: "Aplomb" },
});
const issue = (path: string) => ({ path, code: "invalidField", params: {} });
const refusal: Refusal = {
  error: { code: "invalidBody", params: {} },
  issues: [issue("/name/fr"), issue("/description")],
  etag: null,
};

describe("editorReducer", () => {
  it("keeps the other fields of the draft on a change", () => {
    expect(changed).toMatchObject({ draft: { name: "Aplomb", text: "T" } });
  });

  it("keeps the draft and the ETag when a save is refused", () => {
    const saving = editorReducer(changed, { type: "writing", write: "save" });
    expect(saving).toMatchObject({ saving: true });
    expect(editorReducer(saving, { type: "refused", refusal })).toMatchObject({
      saving: false,
      draft: { name: "Aplomb" },
      etag: '"a"',
      refusal,
    });
  });

  it("drops the last refusal when saving again", () => {
    const refused = editorReducer(changed, { type: "refused", refusal });
    expect(
      editorReducer(refused, { type: "writing", write: "save" }),
    ).toMatchObject({
      refusal: null,
    });
  });

  const stale: Refusal = {
    error: { code: "preconditionFailed", params: {} },
    issues: [],
    etag: '"b"',
  };
  const refusedStale = editorReducer(changed, {
    type: "refused",
    refusal: stale,
  });

  it("keeps the draft when a stale save is dismissed", () => {
    expect(editorReducer(refusedStale, { type: "dismissed" })).toMatchObject({
      draft: { name: "Aplomb" },
      etag: '"a"',
      refusal: null,
    });
  });

  it("saves the draft over the current ETag on overwrite", () => {
    expect(editorReducer(refusedStale, { type: "overwriting" })).toMatchObject({
      draft: { name: "Aplomb" },
      etag: '"b"',
      saving: true,
      refusal: null,
    });
  });

  it("drops the draft on reload", () => {
    expect(editorReducer(refusedStale, { type: "reloading" })).toEqual(loading);
  });

  it("is stale only on a 412 that names the current ETag", () => {
    expect(staleEtag(stale)).toBe('"b"');
    expect(staleEtag({ ...stale, etag: null })).toBeNull();
    expect(staleEtag(refusal)).toBeNull();
    expect(staleEtag(null)).toBeNull();
  });

  it("ignores edits before the entry is open", () => {
    expect(editorReducer(loading, { type: "writing", write: "save" })).toBe(
      loading,
    );
  });
});

describe("isDirty", () => {
  it("is clean as opened, and dirty once a field differs", () => {
    expect(isDirty(loading)).toBe(false);
    expect(isDirty(opened)).toBe(false);
    expect(isDirty(changed)).toBe(true);
  });

  it("is clean again when the field gets its opened value back", () => {
    const change = { name: "Cran" };
    const back = editorReducer(changed, { type: "changed", change });
    expect(isDirty(back)).toBe(false);
  });

  it("stays dirty while a save runs or after it is refused", () => {
    const saving = editorReducer(changed, { type: "writing", write: "save" });
    expect(isDirty(saving)).toBe(true);
    const refused = editorReducer(saving, { type: "refused", refusal });
    expect(isDirty(refused)).toBe(true);
  });
});

describe("issuesOn", () => {
  it("finds the issues of a field, its languages included", () => {
    expect(issuesOn(refusal, "name")).toEqual([issue("/name/fr")]);
    expect(issuesOn(refusal, "tier")).toEqual([]);
  });
});

describe("readWriteReply", () => {
  const schema = {
    safeParse: (v: unknown) => ({ success: true as const, data: v }),
  };

  it("keeps the issues and the current ETag of a refused write", () => {
    const issues = [issue("/name")];
    const error = { code: "preconditionFailed", params: {} };
    const response = new Response(null, {
      status: 412,
      headers: { ETag: '"b"' },
    });
    expect(
      readWriteReply({ error: { error, issues }, response }, schema),
    ).toEqual({ ok: false, refusal: { error, issues, etag: '"b"' } });
  });

  it("names the status of a refusal with no readable body", () => {
    const response = new Response(null, { status: 502 });
    expect(readWriteReply({ error: "Bad", response }, schema)).toMatchObject({
      refusal: { error: { params: { status: 502 } }, issues: [] },
    });
  });
});
