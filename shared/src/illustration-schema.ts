import { z } from "zod";
import { freeTextSchema } from "./free-text.ts";
import { schemaKey } from "./schema-key.ts";

/** The Illustration categories, in the order the Page lists them. */
export const ILLUSTRATION_CATEGORIES = [
  "map",
  "place",
  "npc",
  "lore",
  "handout",
] as const;

/** The image extensions an Illustration `file` may have (as the image route serves). */
export const ILLUSTRATION_EXTENSIONS = [
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".avif",
] as const;

export const illustrationIdSchema = z
  .string()
  .regex(/^[a-z0-9][a-z0-9_-]*$/, "Must be a lowercase slug");

/** Whether `file` is not a relative path to an image. */
const unsafeFile = (file: string): boolean => {
  const lower = file.toLowerCase();
  return (
    file.startsWith("/") ||
    file.includes("\\") ||
    file.includes("\0") ||
    file.split("/").some((s) => s === "" || s === "." || s === "..") ||
    !ILLUSTRATION_EXTENSIONS.some((ext) => lower.endsWith(ext))
  );
};

/** A path under the scope's `images/` folder, `/`-separated, with an image extension. */
export const illustrationFileNameSchema = z
  .string()
  .refine((file) => !unsafeFile(file), {
    message: "Must be a relative image path with no `..`",
    params: { code: "unsafeIllustrationFile" },
  });

/** An entry of an `illustrations.json` (Common or a World). */
export const illustrationEntrySchema = z.object({
  id: illustrationIdSchema,
  file: illustrationFileNameSchema,
  title: freeTextSchema,
  category: z.enum(ILLUSTRATION_CATEGORIES),
});

/** The file with each entry left unparsed, so a bad entry costs only itself. */
export const illustrationFileShellSchema = z.object({
  ...schemaKey,
  entries: z.array(z.unknown()),
});

/** The same file with every entry checked: what authors write. */
export const illustrationFileSchema = illustrationFileShellSchema.extend({
  entries: z.array(illustrationEntrySchema),
});

export type IllustrationCategory = (typeof ILLUSTRATION_CATEGORIES)[number];
export type IllustrationEntry = z.infer<typeof illustrationEntrySchema>;
export type IllustrationFile = z.infer<typeof illustrationFileSchema>;
