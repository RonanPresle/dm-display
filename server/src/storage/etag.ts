import { createHash } from "node:crypto";

const sha256 = (data: string | Buffer) =>
  createHash("sha256").update(data).digest("hex");

/** The ETag of a whole file (a Scenario, a track list): its bytes. */
export const fileEtag = (bytes: Buffer | string) => sha256(bytes);

/**
 * The ETag of one entry as stored: its parsed JSON, so that only a change to
 * the entry changes it, not the layout of the file around it.
 */
export const entryEtag = (raw: unknown) => sha256(JSON.stringify(raw));
