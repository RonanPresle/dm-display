import {
  isErrorCode,
  type ErrorCode,
  type ErrorParams,
  type ParamValue,
} from "@dm-display/shared";
import { errMsg } from "./errors.ts";

/** A validation warning as a code with params (ADR 0003). */
export type ValidationWarning = {
  path: string;
  code: string;
  params: Record<string, ParamValue>;
};

/** The part of a zod issue the mapping reads. */
type SchemaIssue = {
  readonly code: string;
  readonly path: readonly PropertyKey[];
  readonly keys?: readonly string[];
  readonly params?: Readonly<Record<string, unknown>>;
};

/** A warning whose params are checked against its code (ADR 0003). */
export const warning = <C extends ErrorCode>(
  path: string,
  code: C,
  params: ErrorParams<C>,
): ValidationWarning => ({ path, code, params });

const GENERIC_CODES: Readonly<Record<string, ErrorCode>> = {
  invalid_type: "invalidType",
  too_small: "tooSmall",
  too_big: "tooBig",
  invalid_format: "invalidFormat",
  invalid_value: "invalidValue",
  unrecognized_keys: "unrecognizedKeys",
};

const isParam = (v: unknown): v is ParamValue =>
  typeof v === "string" || typeof v === "number";

/** A custom issue names its business code, and its params, in `params`. */
const businessWarning = (path: string, field: string, issue: SchemaIssue) => {
  const { code, ...rest } = issue.params ?? {};
  if (typeof code !== "string" || !isErrorCode(code)) return undefined;
  const params: Record<string, ParamValue> = { field };
  for (const [k, v] of Object.entries(rest)) if (isParam(v)) params[k] = v;
  return { path, code, params };
};

const issueWarning = (
  path: string,
  issue: SchemaIssue,
  at: readonly PropertyKey[],
): ValidationWarning => {
  const field = [...at, ...issue.path].map(String).join(".");
  if (issue.code === "custom")
    return (
      businessWarning(path, field, issue) ??
      warning(path, "invalidField", { field })
    );
  const code = GENERIC_CODES[issue.code] ?? "invalidField";
  if (code === "unrecognizedKeys")
    return warning(path, code, { field, keys: (issue.keys ?? []).join(", ") });
  return { path, code, params: { field } };
};

/**
 * One warning per schema issue in the file at `path` (relative to DATA_DIR).
 * `at` locates the parsed value inside the file, e.g. `[3]` for its 4th entry.
 */
export const schemaWarnings = (
  path: string,
  { issues }: { readonly issues: readonly SchemaIssue[] },
  at: readonly PropertyKey[],
): ValidationWarning[] => issues.map((i) => issueWarning(path, i, at));

/** A file that could not be read or parsed as JSON. */
export const fileWarning = (path: string, err: unknown): ValidationWarning =>
  warning(path, err instanceof SyntaxError ? "invalidJson" : "readError", {
    detail: errMsg(err),
  });
