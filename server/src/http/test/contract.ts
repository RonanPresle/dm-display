/** `openapi.json` as committed, and its validator over real responses. */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";

interface Declared {
  operationId: string;
  responses: Record<
    string,
    { content?: Record<string, { schema?: object }> } | undefined
  >;
}
interface Contract {
  paths: Record<string, Record<string, Declared>>;
  components: object;
}

export const repoFile = (path: string) =>
  fileURLToPath(new URL(`../../../../${path}`, import.meta.url));
const contract: Contract = JSON.parse(
  await readFile(repoFile("openapi.json"), "utf8"),
);

export const operations = Object.entries(contract.paths).flatMap(
  ([path, methods]) =>
    Object.entries(methods).map(([method, declared]) => ({
      path,
      method,
      ...declared,
    })),
);

/** What the contract's validator says of one response of `operationId`. */
export async function validated(operationId: string, res: Response) {
  const declared = operations.find((o) => o.operationId === operationId)
    ?.responses[res.status];
  const type = res.headers.get("content-type")?.split(";")[0] ?? "";
  const schema = declared?.content?.[type]?.schema;
  // A response declared without content has to come without one.
  if (declared && !declared.content && !type)
    return { status: res.status, errors: null };
  if (!schema) return { status: res.status, errors: "undeclared response" };
  if (type !== "application/json") return { status: res.status, errors: null };
  const validate = new Ajv2020({ strict: false }).compile({
    ...schema,
    components: contract.components,
  });
  validate(await res.clone().json());
  return { status: res.status, errors: validate.errors ?? null };
}
