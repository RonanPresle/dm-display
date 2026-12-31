/** POST of an image file: raw bytes, with their type and a filename hint. */
import type { IncomingMessage, ServerResponse } from "node:http";
import { IMAGE_MAX_BYTES, IMAGE_TYPES } from "@dm-display/shared";
import { createImage } from "../domain/images.ts";
import type { DomainCode } from "../domain/result.ts";
import { apiError } from "../storage/errors.ts";
import {
  COMMON_SCOPE,
  openDataDir,
  scopeDir,
  scopeOf,
  type Scope,
} from "../storage/layout.ts";
import { decodeSafeSegment } from "../storage/paths.ts";
import { rawParam, type Exchange, type Handler } from "./exchange.ts";
import { fail, send, sendError, sendRefused } from "./send.ts";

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

const nameHint = (req: IncomingMessage) =>
  new URL(req.url ?? "/", "http://localhost").searchParams.get("name") ?? "";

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

async function upload(
  { req, res, dataDir }: Exchange,
  scope: Scope | null,
  folder: string | null,
) {
  if (scope === null || folder === null) return fail(res, "invalidPath");
  const open = await openDataDir(dataDir);
  if (!open.ok) return sendError(res, open.error, {});
  const type = contentType(req);
  if (!Object.values(IMAGE_TYPES).includes(type))
    return refuseFile(res, "unsupportedMediaType");
  const made = await createImage(open.data, scope, folder, {
    bytes: await readImage(req),
    type,
    name: nameHint(req),
  });
  if (!made.ok) return refuse(res, made.code);
  const file = made.path.split("/").map(encodeURIComponent).join("/");
  const headers = { Location: `${urlOf(scope)}/images/${file}` };
  send(res, 201, { path: made.path }, headers);
}

const createCommonImage: Handler = (context, x) =>
  upload(x, COMMON_SCOPE, decodeSafeSegment(rawParam(context, x, "path")));

const createWorldImage: Handler = (context, x) => {
  const world = decodeSafeSegment(rawParam(context, x, "world"));
  const scope = world === null ? null : scopeOf(world);
  return upload(x, scope, decodeSafeSegment(rawParam(context, x, "path")));
};

export const imageHandlers = { createCommonImage, createWorldImage };
