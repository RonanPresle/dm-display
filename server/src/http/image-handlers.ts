/** POST of an image file: raw bytes, with their type and a filename hint. */
import type { IncomingMessage, ServerResponse } from "node:http";
import { IMAGE_MAX_BYTES, IMAGE_TYPES } from "@dm-display/shared";
import {
  commonUploadParams,
  uploadQuery,
  worldUploadParams,
} from "@dm-display/shared/openapi";
import { createImage } from "../domain/images.ts";
import type { DomainCode } from "../domain/result.ts";
import { apiError } from "../storage/errors.ts";
import {
  COMMON_SCOPE,
  scopeDir,
  scopeOf,
  type Scope,
} from "../storage/layout.ts";
import { onDataDir, paramsOf, queryParams, type ParamsOf } from "./exchange.ts";
import { fail, send, sendRefused } from "./send.ts";

/**
 * The body, read to its end so that the client gets the answer, but kept only
 * until it is over the limit.
 */
async function readImage(req: IncomingMessage) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    if (size <= IMAGE_MAX_BYTES && chunk instanceof Buffer) {
      chunks.push(chunk);
      size += chunk.length;
    }
  }
  return Buffer.concat(chunks);
}

const contentType = (req: IncomingMessage) =>
  req.headers["content-type"]?.split(";")[0]?.trim().toLowerCase() ?? "";

/** `/api/common/…` or `/api/worlds/<world>/…`, the URL of a scope's files. */
const urlOf = (scope: Scope) =>
  `/api/${scopeDir(scope).split("/").map(encodeURIComponent).join("/")}`;

/** A refusal of the file itself (413, 415) says so as the body's issue. */
const refuseFile = (
  res: ServerResponse,
  code: "payloadTooLarge" | "imageTypeMismatch" | "unsupportedMediaType",
) => sendRefused(res, apiError(code, {}));

function refuse(res: ServerResponse, code: DomainCode) {
  if (code === "payloadTooLarge" || code === "imageTypeMismatch")
    return refuseFile(res, code);
  return fail(res, code);
}

/** A POST of an image to the scope and folder its path names. */
const upload = <P extends { path: string }>(
  params: ParamsOf<P>,
  scopeIn: (params: P) => Scope,
) =>
  onDataDir(params, async (dataDir, given, x) => {
    const { req, res } = x;
    const scope = scopeIn(given);
    const type = contentType(req);
    if (!Object.values(IMAGE_TYPES).includes(type))
      return refuseFile(res, "unsupportedMediaType");
    const made = await createImage(dataDir, scope, given.path, {
      bytes: await readImage(req),
      type,
      name: queryParams(uploadQuery, x).name ?? "",
    });
    if (!made.ok) return refuse(res, made.code);
    const file = made.path.split("/").map(encodeURIComponent).join("/");
    const headers = { Location: `${urlOf(scope)}/images/${file}` };
    send(res, 201, { path: made.path }, headers);
  });

const inCommon = paramsOf(commonUploadParams);
const inWorld = paramsOf(worldUploadParams);

export const imageHandlers = {
  createCommonImage: upload(inCommon, () => COMMON_SCOPE),
  createWorldImage: upload(inWorld, ({ world }) => scopeOf(world)),
};
