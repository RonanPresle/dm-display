import { z } from "zod";

/**
 * The closed list of Official books (ADR 0005). All of them form one
 * Official category; the interface catalog labels each one in French and
 * English (`officialBooks`).
 */
export const OFFICIAL_BOOKS = [
  "core",
  "expanded-players-guide",
  "realms-of-terrinoth",
  "lesser-evils",
  "shadow-of-the-beanstalk",
  "talents-expanded",
] as const;

export const officialBookSchema = z.enum(OFFICIAL_BOOKS);

export type OfficialBook = z.infer<typeof officialBookSchema>;
