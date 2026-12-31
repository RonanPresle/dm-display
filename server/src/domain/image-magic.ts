/** Which image type a file's first bytes say it is. */

/** Whether the bytes at `at` are `magic`, one byte per character. */
const holds = (bytes: Uint8Array, at: number, magic: string) =>
  Buffer.from(magic, "latin1").equals(bytes.subarray(at, at + magic.length));

/** An ISO media file whose major or compatible brands include an AVIF one. */
function isAvif(bytes: Uint8Array) {
  if (!holds(bytes, 4, "ftyp")) return false;
  const size = Buffer.from(bytes.subarray(0, 4)).readUInt32BE();
  // The major brand, then the compatible ones; a minor version lies between.
  for (let at = 8; at < Math.min(size, bytes.length); at += 4)
    if (at !== 12 && (holds(bytes, at, "avif") || holds(bytes, at, "avis")))
      return true;
  return false;
}

const MAGIC: Readonly<Record<string, (bytes: Uint8Array) => boolean>> = {
  "image/png": (b) => holds(b, 0, "\x89PNG\r\n\x1a\n"),
  "image/jpeg": (b) => holds(b, 0, "\xff\xd8\xff"),
  "image/gif": (b) => holds(b, 0, "GIF87a") || holds(b, 0, "GIF89a"),
  "image/webp": (b) => holds(b, 0, "RIFF") && holds(b, 8, "WEBP"),
  "image/avif": isAvif,
};

export const imageType = (bytes: Uint8Array): string | undefined =>
  Object.entries(MAGIC).find(([, matches]) => matches(bytes))?.[0];
