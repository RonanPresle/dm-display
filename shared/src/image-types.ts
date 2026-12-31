/** The largest image the server takes: 20 MB (ADR 0004). */
export const IMAGE_MAX_BYTES = 20 * 1024 * 1024;

/**
 * The image types a DATA_DIR image may have, by lowercase extension: what the
 * image routes serve, and what Illustrations and portraits may point to.
 */
export const IMAGE_TYPES: Readonly<Record<string, string>> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
};
