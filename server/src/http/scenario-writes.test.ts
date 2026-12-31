import { createHash } from "node:crypto";
import { rm, symlink } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { repoFile } from "./test/contract.ts";
import { writeServer } from "./test/write-server.ts";

const { text, send, request, root } = writeServer();

const one = "/api/worlds/eldoria/scenario";
const file = "worlds/eldoria/scenario.md";

const read = () => send("getScenario", "GET", one);
const remove = () => rm(join(root(), file));
const link = (target: string) => symlink(target, join(root(), file));
const fetchRaw = (body: string) => request(one, { method: "PUT", body });

describe("Scenario reads", () => {
  it("gives the hash of the file's bytes as ETag", async () => {
    const hash = createHash("sha256")
      .update(await text(file))
      .digest("hex");
    expect((await read()).headers.get("etag")).toBe(`"${hash}"`);
  });
});

const none = { "If-None-Match": "*" };
const put = (markdown: string, etag?: string | null, also = {}) =>
  send("replaceScenario", "PUT", one, { markdown }, etag, also);
const create = (markdown: string) => put(markdown, null, none);
const currentEtag = async () => (await read()).headers.get("etag");
const hashOf = (content: string) =>
  `"${createHash("sha256").update(content).digest("hex")}"`;

describe("Scenario writes", () => {
  it("creates one with `If-None-Match: *`", async () => {
    await remove();
    const made = await create("# Act I");
    expect(made.status).toBe(201);
    expect(made.body).toEqual({
      scenario: { markdown: "# Act I\n" },
      warnings: [],
    });
    expect(await text(file)).toBe("# Act I\n");
    expect(made.headers.get("etag")).toBe(hashOf("# Act I\n"));
  });

  it("does not create over one that exists", async () => {
    const before = await text(file);
    const refused = await create("# Act I");
    expect(refused.status).toBe(412);
    expect(refused.body.error.code).toBe("preconditionFailed");
    expect(refused.headers.get("etag")).toBe(hashOf(before));
    expect(await text(file)).toBe(before);
  });

  it("replaces one, reporting its unresolved References", async () => {
    const saved = await put("[[npcs:nobody]]", await currentEtag());
    expect(saved.status).toBe(200);
    expect(saved.body.warnings).toMatchObject([
      { path: file, code: "unknownNpcReference" },
    ]);
    expect(saved.headers.get("etag")).toBe(await currentEtag());
    expect(await text(file)).toBe("[[npcs:nobody]]\n");
  });

  it("stores LF line endings and one trailing newline", async () => {
    await put("# A\r\n\r\ntext\r\n\r\n\r\n", await currentEtag());
    expect(await text(file)).toBe("# A\n\ntext\n");
  });

  it("refuses a stale replace with the current ETag", async () => {
    const stale = await currentEtag();
    const saved = await put("one", stale);
    const refused = await put("two", stale);
    expect(refused.status).toBe(412);
    expect(refused.headers.get("etag")).toBe(saved.headers.get("etag"));
    expect(await text(file)).toBe("one\n");
  });

  it("refuses to replace one that is gone", async () => {
    const etag = await currentEtag();
    await remove();
    const refused = await put("back", etag);
    expect(refused.status).toBe(412);
    expect(refused.headers.get("etag")).toBeNull();
  });

  it.each([
    ["no precondition", {}],
    ["an `If-None-Match` other than `*`", { "If-None-Match": '"abc"' }],
  ])("answers 428 to %s", async (_, headers) => {
    const before = await text(file);
    const refused = await put("x", null, headers);
    expect(refused.status).toBe(428);
    expect(refused.body.error.code).toBe("preconditionRequired");
    expect(await text(file)).toBe(before);
  });

  it("answers 404 to an unknown World", async () => {
    const path = "/api/worlds/nowhere/scenario";
    const body = { markdown: "x" };
    const refused = await send(
      "replaceScenario",
      "PUT",
      path,
      body,
      null,
      none,
    );
    expect(refused.status).toBe(404);
  });

  it("answers 415 to a body that is not JSON", async () => {
    const res = await fetchRaw("# Act I");
    expect(res.status).toBe(415);
  });

  it("answers 400 to a body without its text", async () => {
    const etag = await currentEtag();
    const refused = await send("replaceScenario", "PUT", one, {}, etag);
    expect(refused.status).toBe(400);
    expect(refused.body.issues).toMatchObject([{ path: "/markdown" }]);
  });

  it("never writes through a Scenario that leaves DATA_DIR", async () => {
    await remove();
    await link(repoFile("README.md"));
    const refused = await create("x");
    expect(refused.status).toBe(403);
  });
});
