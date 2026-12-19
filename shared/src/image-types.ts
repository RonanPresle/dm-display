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
