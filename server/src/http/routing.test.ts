import { request, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { buffer } from "node:stream/consumers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAppServer } from "./app.ts";

let server: Server;
let port = 0;
beforeAll(async () => {
  server = createAppServer(undefined);
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  port = (server.address() as AddressInfo).port;
});
afterAll(() => new Promise<void>((r) => server.close(() => r())));

/** The request target is sent as is, without `fetch`'s normalisation. */
async function send(method: string, path: string) {
  const res = await new Promise<IncomingMessage>((ok, fail) =>
    request({ hostname: "127.0.0.1", port, path, method }, ok)
      .on("error", fail)
      .end(),
  );
  const body = (await buffer(res)).toString("utf8");
  const code = body ? JSON.parse(body).error.code : null;
  return [res.statusCode, code, res.headers.allow];
}

describe("routing", () => {
  it.each([
    "/api/worlds/",
    "/api/worlds/eldoria",
    "/api/worlds/eldoria/scenario/",
    "/api/worlds/a/b/scenario",
    "/api/common/images",
    "/api/world%73",
    "//api/worlds",
    "/",
  ])("answers 404 to GET %s", async (path) => {
    expect(await send("GET", path)).toEqual([404, "notFound", undefined]);
  });

  it.each(["POST", "DELETE"])(
    "answers 404 to %s on an unknown path",
    async (method) => {
      expect(await send(method, "/api/unknown")).toEqual([
        404,
        "notFound",
        undefined,
      ]);
    },
  );

  it.each([
    "/api/worlds//scenario",
    "/api/worlds/%ZZ/scenario",
    "/api/worlds/%ZZ/images/a.png",
    "/api/worlds//images/a.png",
    "/api/common/images/",
    "/api/common/images/%ZZ.png",
    "/api/common/images/a//b.png",
  ])("refuses the unsafe path %s", async (path) => {
    expect(await send("GET", path)).toEqual([400, "invalidPath", undefined]);
  });

  it("ignores the query string", async () => {
    expect(await send("GET", "/api/worlds?a=%ZZ")).toEqual([
      503,
      "dataDirNotConfigured",
      undefined,
    ]);
  });

  it("answers 405 with Allow to a DELETE of a Scenario", async () => {
    expect(await send("DELETE", "/api/worlds/eldoria/scenario")).toEqual([
      405,
      "methodNotAllowed",
      "GET, PUT",
    ]);
  });

  it.each([
    ["OPTIONS", "/api/npcs"],
    // The Critical Injury table is read-only.
    ["POST", "/api/rules"],
  ])("answers 405 with Allow to %s %s", async (method, path) => {
    expect(await send(method, path)).toEqual([405, "methodNotAllowed", "GET"]);
  });

  it.each([
    ["PUT", "/api/common/images/maps/a.png"],
    ["DELETE", "/api/worlds/eldoria/images/a.png"],
  ])("never changes an image: 405 to %s %s", async (method, path) => {
    expect(await send(method, path)).toEqual([
      405,
      "methodNotAllowed",
      "GET, POST",
    ]);
  });

  it("answers 405 to HEAD", async () => {
    expect(await send("HEAD", "/api/npcs")).toEqual([405, null, "GET"]);
  });
});
