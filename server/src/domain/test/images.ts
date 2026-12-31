/** Smallest files that carry each image type's magic number, for tests. */
const bytes = (...parts: (string | number[])[]) =>
  Buffer.concat(
    parts.map((part) =>
      typeof part === "string"
        ? Buffer.from(part, "latin1")
        : Buffer.from(part),
    ),
  );

export const imageBytes: Record<string, Buffer> = {
  "image/png": bytes([0x89], "PNG\r\n", [0x1a, 0x0a]),
  "image/jpeg": bytes([0xff, 0xd8, 0xff, 0xe0]),
  "image/gif": bytes("GIF89a"),
  "image/webp": bytes("RIFF", [4, 0, 0, 0], "WEBP"),
  // The major brand is a generic one: `avif` is among the compatible brands.
  "image/avif": bytes([0, 0, 0, 24], "ftypmif1", [0, 0, 0, 0], "miafavif"),
};

/** A file of `size` bytes that starts as a PNG. */
export const pngOfSize = (size: number) => {
  const file = Buffer.alloc(size);
  file.set(imageBytes["image/png"] ?? []);
  return file;
};
