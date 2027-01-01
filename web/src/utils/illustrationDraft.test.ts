import { describe, expect, it } from "vitest";
import { fakeApi } from "../test/fakeApi";
import { illustrationAccess, newIllustrationAccess } from "./illustrationDraft";

const ENTRY = {
  id: "old-map",
  file: "illustrations/old.png",
  title: "Carte",
  category: "map" as const,
  world: "eldoria",
};
const UPLOAD = "/api/worlds/eldoria/images/illustrations?name=new.png";
const png = new File(["bytes"], "new.png", { type: "image/png" });

function api() {
  const fake = fakeApi();
  fake.serve(`POST ${UPLOAD}`, { path: "illustrations/new.png" }, 201);
  fake.serve("PUT /api/illustrations/old-map?currentWorld=eldoria", {}, 200);
  return fake;
}

const draft = {
  ...illustrationAccess("old-map", "eldoria").toDraft(ENTRY),
  titleEn: "Map",
};

describe("saving an Illustration", () => {
  it("keeps the image when none was picked", async () => {
    const fake = api();
    await illustrationAccess("old-map", "eldoria").replace(
      draft,
      ENTRY,
      '"e1"',
      fake.fetch,
    );
    expect(fake.writes).toEqual([
      {
        url: "/api/illustrations/old-map?currentWorld=eldoria",
        method: "PUT",
        ifMatch: '"e1"',
        body: { ...ENTRY, title: { fr: "Carte", en: "Map" } },
      },
    ]);
  });

  it("uploads the picked image to the scope, then saves its path", async () => {
    const fake = api();
    const picked = { ...draft, picked: png };
    await illustrationAccess("old-map", "eldoria").replace(
      picked,
      ENTRY,
      '"e1"',
      fake.fetch,
    );
    expect(fake.writes.map((w) => w.url)).toEqual([
      UPLOAD,
      "/api/illustrations/old-map?currentWorld=eldoria",
    ]);
    expect(fake.writes[0]?.body).toBe(png);
    expect(fake.writes[1]?.body).toMatchObject({
      file: "illustrations/new.png",
    });
  });

  it("does not upload the same image again when the save is retried", async () => {
    const fake = api();
    const access = illustrationAccess("old-map", "eldoria");
    const picked = { ...draft, picked: png };
    await access.replace(picked, ENTRY, '"e1"', fake.fetch);
    await access.replace(picked, ENTRY, '"e2"', fake.fetch);
    expect(fake.writes.filter((w) => w.url === UPLOAD)).toHaveLength(1);
  });

  it("saves no entry when the upload is refused", async () => {
    const fake = api();
    fake.fail(`POST ${UPLOAD}`, "payloadTooLarge", 413);
    const outcome = await illustrationAccess("old-map", "eldoria").replace(
      { ...draft, picked: png },
      ENTRY,
      '"e1"',
      fake.fetch,
    );
    expect(outcome).toMatchObject({
      refusal: { error: { code: "payloadTooLarge" } },
    });
    expect(fake.writes).toHaveLength(1);
  });

  describe("when the image to move cannot be read", () => {
    const OLD = "/api/worlds/eldoria/images/illustrations/old.png";
    const move = (response: Response) => {
      const access = illustrationAccess("old-map", "eldoria");
      return access.replace(
        { ...draft, world: null },
        ENTRY,
        '"e1"',
        (url, init) =>
          url === OLD ? Promise.resolve(response) : api().fetch(url, init),
      );
    };

    it("answers with the refusal, even with no JSON body", async () => {
      const outcome = await move(new Response("Nope", { status: 502 }));
      expect(outcome).toMatchObject({
        refusal: { error: { params: { status: 502 } } },
      });
    });

    it("throws when the body cannot be received", async () => {
      const broken = new ReadableStream({
        start: (c) => c.error(new TypeError("connection lost")),
      });
      await expect(move(new Response(broken, { status: 502 }))).rejects.toThrow(
        "connection lost",
      );
    });
  });

  it("names Common's entry by an empty World", async () => {
    const fake = fakeApi();
    const url = "/api/illustrations/old-map?currentWorld=";
    fake.serve(`DELETE ${url}`, null, 204);
    const common = { ...ENTRY, world: null };
    await illustrationAccess("old-map", null).remove?.(
      common,
      '"e1"',
      fake.fetch,
    );
    expect(fake.writes).toMatchObject([{ url, method: "DELETE" }]);
  });

  it("creates a Common entry with the image uploaded to Common", async () => {
    const fake = fakeApi();
    const url = "/api/common/images/illustrations?name=new.png";
    fake.serve(`POST ${url}`, { path: "illustrations/new.png" }, 201);
    fake.serve("POST /api/illustrations", {}, 201);
    const access = newIllustrationAccess(null, "lore");
    await access.create(
      { ...access.draft, titleFr: "Ruines", picked: png },
      fake.fetch,
    );
    expect(fake.writes[1]?.body).toEqual({
      file: "illustrations/new.png",
      title: { fr: "Ruines", en: "" },
      category: "lore",
      world: null,
    });
  });
});
