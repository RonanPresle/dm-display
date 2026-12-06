export const errMsg = (e: unknown): string =>
  e instanceof Error ? e.message : String(e);

export const errCode = (e: unknown): string | undefined =>
  e instanceof Error && "code" in e && typeof e.code === "string"
    ? e.code
    : undefined;
