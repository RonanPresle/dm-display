import type { Talent } from "@dm-display/shared";
import { act, renderHook, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi } from "../test/fakeApi";
import { talentAccess } from "../utils/talentDraft";
import { useEntryEditor } from "./useEntryEditor";

const URL = "/api/talents/grit";
const GRIT: Talent = {
  id: "grit",
  tier: 1,
  activation: "passive",
  ranked: false,
  source: "Table",
  name: "Cran",
  description: "T",
};
const access = talentAccess("grit");
const onSaved = vi.fn<() => void>();
const onDeleted = vi.fn<() => void>();
const onStale = vi.fn<() => void>();

let api: ReturnType<typeof fakeApi>;
const serveOpen = (etag: string) =>
  api.serve(URL, { talent: GRIT, warnings: [] }, 200, { ETag: etag });
const serveDeleted = () => api.serve(`DELETE ${URL}`, null, 204);
const serveStale = () =>
  api.serve(
    `DELETE ${URL}`,
    { error: { code: "preconditionFailed", params: {} } },
    412,
    { ETag: '"v2"' },
  );

beforeEach(() => {
  api = fakeApi();
  serveOpen('"v1"');
  onSaved.mockClear();
  onDeleted.mockClear();
  onStale.mockClear();
});

const open = async () => {
  const { result } = renderHook(
    () => useEntryEditor(access, { onSaved, onStale, onDeleted }, api.fetch),
    { wrapper: StrictMode },
  );
  await waitFor(() => expect(result.current.state.kind).toBe("editing"));
  return result;
};
const remove = async (result: Awaited<ReturnType<typeof open>>) => {
  await act(() => result.current.remove());
};

describe("useEntryEditor delete", () => {
  it("deletes the version it opened", async () => {
    serveDeleted();
    await remove(await open());

    expect(api.writes).toEqual([
      { url: URL, method: "DELETE", ifMatch: '"v1"', body: undefined },
    ]);
    expect(onDeleted).toHaveBeenCalledOnce();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("turns a stale delete into a delete conflict", async () => {
    serveStale();
    const result = await open();
    await remove(result);

    expect(result.current.conflict?.write).toBe("delete");
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it("deletes the current version on Delete anyway", async () => {
    serveStale();
    const result = await open();
    await remove(result);
    serveDeleted();
    await act(async () => result.current.conflict?.overwrite());

    expect(api.writes.map((w) => [w.method, w.ifMatch])).toEqual([
      ["DELETE", '"v1"'],
      ["DELETE", '"v2"'],
    ]);
    expect(onDeleted).toHaveBeenCalledOnce();
  });

  it("opens the entry again on Reload, without deleting", async () => {
    serveStale();
    const result = await open();
    await remove(result);
    serveOpen('"v2"');
    act(() => result.current.conflict?.reload());

    await waitFor(() => expect(result.current.state.kind).toBe("editing"));
    expect(result.current.conflict).toBeNull();
    expect(api.writes).toHaveLength(1);
    serveDeleted();
    await remove(result);
    expect(api.writes.at(-1)?.ifMatch).toBe('"v2"');
  });
});
