import { readFile } from "node:fs/promises";

/** A JSON syntax error at a 1-based line and column of its text. */
export class InvalidJsonError extends Error {
  readonly line: number;
  readonly column: number;
  constructor(line: number, column: number) {
    super(`Invalid JSON at line ${line}, column ${column}`);
    this.line = line;
    this.column = column;
  }
}

const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
// Any character from space up, except `"` and `\`, or an escape.
const STRING_START = /"(?:[ !#-[\]-\uffff]|\\(?:["\\/bfnrt]|u[\da-fA-F]{4}))*/y;

/**
 * The offset of the first syntax error in `text`, found by walking the JSON
 * grammar, so no engine message text is parsed.
 */
const errorOffset = (text: string): number => {
  let i = 0;
  const fail = (at = i): never => {
    throw at;
  };
  const ws = () => {
    while (" \t\n\r".includes(text[i] ?? "x")) i++;
  };
  const match = (re: RegExp) => {
    re.lastIndex = i;
    return re.exec(text)?.[0];
  };
  const expect = (c: string) => (text[i] === c ? i++ : fail());
  const items = (close: string, item: () => void) => {
    i++;
    ws();
    if (text[i] === close) return i++;
    for (;;) {
      item();
      ws();
      if (text[i] === close) return i++;
      expect(",");
      ws();
    }
  };
  const string = () => {
    i += match(STRING_START)?.length ?? 0;
    expect('"');
  };
  const value = (): void => {
    const c = text[i];
    if (c === "{")
      items("}", () => {
        if (text[i] !== '"') fail();
        string();
        ws();
        expect(":");
        ws();
        value();
      });
    else if (c === "[") items("]", value);
    else if (c === '"') string();
    else if (c === "-" || /\d/.test(c ?? "")) {
      const n = match(NUMBER);
      if (n === undefined) fail(i + 1);
      i += n?.length ?? 0;
    } else {
      const word = ["true", "false", "null"].find((w) => w[0] === c);
      if (word === undefined) fail();
      for (const ch of word ?? "") expect(ch);
    }
  };
  try {
    ws();
    value();
    ws();
    return i < text.length ? i : -1;
  } catch (at) {
    if (typeof at === "number") return at;
    throw at;
  }
};

/** `JSON.parse`, throwing an {@link InvalidJsonError} on a syntax error. */
export const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch (err) {
    if (!(err instanceof SyntaxError)) throw err;
    const at = Math.max(errorOffset(text), 0);
    const lines = text.slice(0, at).split("\n");
    throw new InvalidJsonError(lines.length, (lines.at(-1)?.length ?? 0) + 1);
  }
};

/** Reads a UTF-8 JSON file; see {@link parseJson} for syntax errors. */
export const readJsonFile = async (path: string): Promise<unknown> =>
  parseJson(await readFile(path, "utf8"));
