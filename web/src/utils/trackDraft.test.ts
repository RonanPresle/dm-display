import type { MusicTrack } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { fakeApi } from "../test/fakeApi";
import { newTrackAccess, trackAccess, type TrackDraft } from "./trackDraft";

const URL_A = "https://youtu.be/AAAAAAAAAAA";
const URL_B = "https://youtu.be/BBBBBBBBBBB";
const A = { title: "A", url: URL_A };
const B = { title: "B", url: URL_B };
const COMMON = "/api/common/music";
const WORLD = "/api/worlds/eldoria/music";

const track: MusicTrack = {
  id: "/BBBBBBBBBBB",
  title: "B",
  videoId: "BBBBBBBBBBB",
  world: null,
};
const draft: TrackDraft = { title: " B2 ", url: URL_B, world: null };
const body = (entries: object[], warnings: object[] = []) => ({
  music: { entries },
  warnings,
});
const WARNING = {
  path: "worlds/eldoria/music.json",
  code: "invalidYoutubeUrl",
  params: { field: "entries.0.url" },
};

function api(common: object[], world: object[] | null) {
  const fake = fakeApi();
  fake.serve(COMMON, body(common), 200, { ETag: '"c1"' });
  if (world) fake.serve(WORLD, body(world), 200, { ETag: '"w1"' });
  else fake.fail(WORLD, "notFound", 404);
  for (const url of [COMMON, WORLD])
    fake.serve(`PUT ${url}`, body([]), 200, { ETag: '"next"' });
  return fake;
}

const written = (fake: ReturnType<typeof api>) =>
  fake.writes.map((w) => [w.url, w.body, w.ifNoneMatch ?? w.ifMatch]);
const list = { entries: [A, B] };

describe("trackAccess", () => {
  it("saves the whole list with the edited track in place", async () => {
    const fake = api([A, B], null);
    await trackAccess(track).replace(draft, list, '"c1"', fake.fetch);
    expect(written(fake)).toEqual([
      [COMMON, { entries: [A, { title: "B2", url: URL_B }] }, '"c1"'],
    ]);
  });

  it("removes the track from its list", async () => {
    const fake = api([A, B], null);
    await trackAccess(track).remove?.(list, '"c1"', fake.fetch);
    expect(written(fake)).toEqual([[COMMON, { entries: [A] }, '"c1"']]);
  });

  it("moves a track by writing the target list first, creating its file", async () => {
    const fake = api([A, B], null);
    const moved = { ...draft, world: "eldoria" };
    await trackAccess(track).replace(moved, list, '"c1"', fake.fetch);
    expect(written(fake)).toEqual([
      [WORLD, { entries: [{ title: "B2", url: URL_B }] }, "*"],
      [COMMON, { entries: [A] }, '"c1"'],
    ]);
  });

  it("does not add the moved track twice when the move is sent again", async () => {
    const fake = api([A, B], [{ title: "B2", url: URL_B }]);
    const moved = { ...draft, world: "eldoria" };
    await trackAccess(track).replace(moved, list, '"c1"', fake.fetch);
    expect(written(fake)).toEqual([[COMMON, { entries: [A] }, '"c1"']]);
  });

  it("leaves the target alone when the source changed since it was opened", async () => {
    const fake = api([A, B], null);
    const moved = { ...draft, world: "eldoria" };
    await trackAccess(track).replace(moved, list, '"old"', fake.fetch);
    expect(fake.writes.map((w) => [w.url, w.ifMatch])).toEqual([
      [COMMON, '"old"'],
    ]);
  });

  it("does not offer the target's ETag when a move's target changes under it", async () => {
    const fake = api([A, B], [A]);
    const stale = { error: { code: "preconditionFailed", params: {} } };
    fake.serve(`PUT ${WORLD}`, stale, 412, { ETag: '"w2"' });
    const moved = { ...draft, world: "eldoria" };
    const outcome = await trackAccess(track).replace(
      moved,
      list,
      '"c1"',
      fake.fetch,
    );
    // With one, Overwrite would resend the source over the target's version.
    expect(outcome).toMatchObject({
      refusal: { error: { code: "preconditionFailed" }, etag: null },
    });
    expect(fake.writes.map((w) => w.url)).toEqual([WORLD]);
  });

  it("leaves both lists alone when the source of a move has invalid tracks", async () => {
    const fake = api([A, B], null);
    fake.serve(COMMON, body([A, B], [WARNING]), 200, { ETag: '"c1"' });
    const moved = { ...draft, world: "eldoria" };
    const outcome = await trackAccess(track).replace(
      moved,
      list,
      '"c1"',
      fake.fetch,
    );
    expect(fake.writes).toEqual([]);
    expect(outcome).toMatchObject({
      ok: false,
      refusal: { error: { code: "invalidEntries" } },
    });
  });
});

describe("newTrackAccess", () => {
  it("appends to the chosen scope's current list", async () => {
    const fake = api([A], [B]);
    const added = { title: "A", url: URL_A, world: "eldoria" };
    await newTrackAccess("eldoria").create(added, fake.fetch);
    expect(written(fake)).toEqual([[WORLD, { entries: [B, A] }, '"w1"']]);
  });
});
