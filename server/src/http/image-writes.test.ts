import { IMAGE_MAX_BYTES } from "@dm-display/shared";
import { describe, expect, it } from "vitest";
import { pngOfSize } from "../domain/test/images.ts";
import { writeServer } from "./test/write-server.ts";

const { get, upload } = writeServer();

const WORLD = "/api/worlds/eldoria/images/illustrations";
const png = pngOfSize(8);
const post = (path: string, body = png, type = "image/png") =>
  upload(
    path.startsWith("/api/common") ? "createCommonImage" : "createWorldImage",
    path,
    body,
    type,
  );

describe("image uploads", () => {
  it.each([
    ["/api/common/images/pnj", "/api/common/images/pnj/", "pnj/"],
    [WORLD, `${WORLD}/`, "illustrations/"],
  ])("creates one on %s: 201, Location, path, served", async (url, at, dir) => {
    const made = await post(`${url}?name=Old%20%C3%89lan.png`);
    expect(made.status).toBe(201);
    expect(made.body).toEqual({ path: `${dir}old-elan.png` });
    expect(made.headers.get("location")).toBe(`${at}old-elan.png`);
    const served = await get(made.headers.get("location") ?? "");
    expect(served.headers.get("content-type")).toBe("image/png");
    expect(Buffer.from(await served.arrayBuffer())).toEqual(png);
  });

  it("suffixes a clash and keeps the first file", async () => {
    await post(`${WORLD}?name=map`);
    const second = await post(`${WORLD}?name=map`, png, "image/PNG; foo=bar");
    expect(second.body).toEqual({ path: "illustrations/map-2.png" });
    expect((await get(`${WORLD}/map.png`)).status).toBe(200);
  });

  it("names a file with no name hint after its type", async () => {
    const made = await post(WORLD);
    expect(made.body).toEqual({ path: "illustrations/image.png" });
  });

  it.each([
    ["a type that is no image type", "text/plain", "unsupportedMediaType"],
    ["bytes of another type", "image/gif", "imageTypeMismatch"],
  ])("answers 415 to %s", async (_, type, code) => {
    const got = await post(WORLD, png, type);
    expect(got.status).toBe(415);
    expect(got.body).toEqual({
      error: { code, params: {} },
      issues: [{ path: "", code, params: {} }],
    });
  });

  it("takes 20 MB, and answers 413 past it", async () => {
    const at = await post(WORLD, pngOfSize(IMAGE_MAX_BYTES));
    expect(at.status).toBe(201);
    for (const size of [IMAGE_MAX_BYTES + 1, IMAGE_MAX_BYTES * 2]) {
      const over = await post(WORLD, pngOfSize(size));
      expect(over.status).toBe(413);
      expect(over.body).toEqual({
        error: { code: "payloadTooLarge", params: {} },
        issues: [{ path: "", code: "payloadTooLarge", params: {} }],
      });
    }
  });

  it("answers 404 to an unknown World", async () => {
    const got = await post("/api/worlds/nowhere/images/pnj");
    expect(got.status).toBe(404);
    expect(got.body.error.code).toBe("notFound");
  });

  it.each([
    "/api/common/images/.hidden",
    "/api/common/images/a%2Fb",
    "/api/common/images/a/b",
    "/api/common/images/",
    "/api/worlds/.hidden/images/pnj",
  ])("answers 400 to the unsafe %s", async (path) => {
    const got = await post(path);
    expect(got.status).toBe(400);
    expect(got.body.error.code).toBe("invalidPath");
  });

  it("has no PUT or DELETE", async () => {
    for (const method of ["PUT", "DELETE"]) {
      const res = await upload("createCommonImage", WORLD, png, "image/png", {
        method,
      });
      expect(res.status).toBe(405);
      expect(res.headers.get("allow")).toBe("GET, POST");
    }
  });
});
