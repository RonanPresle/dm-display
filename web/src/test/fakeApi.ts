import type { Fetch } from "../utils/apiResponse";

/** What every game-data endpoint serves until a test says otherwise. */
const EMPTY_BODIES: Record<string, unknown> = {
  "/api/worlds": { worlds: [], warnings: [] },
  "/api/rules": {
    states: [],
    qualities: [],
    criticalInjuries: [],
    warnings: [],
  },
  "/api/talents": { talents: [], warnings: [] },
  "/api/npcs": { npcs: [], warnings: [] },
  "/api/music": { tracks: [], warnings: [] },
  "/api/translations": { complete: true, coverage: [], missing: [] },
  "/api/skills": { skills: [], warnings: [] },
  "/api/illustrations": { illustrations: [], warnings: [] },
};

type Reply =
  | { body: unknown; status: number; headers?: Record<string, string> }
  | "unreachable";

/** A request other than a GET, as sent. */
export type Write = {
  url: string;
  method: string;
  body: unknown;
  ifMatch: string | null;
  /** Only on a write that creates. */
  ifNoneMatch?: string;
};

/**
 * An in-memory API keyed by URL, or `<METHOD> <url>` for a write. Like the real `fetch`, it rejects when the
 * request is aborted and replies with a fresh `Response` on every call. A
 * URL it does not know is unreachable.
 */
export function fakeApi() {
  const replies = new Map<string, Reply>(
    Object.entries(EMPTY_BODIES).map(([url, body]) => [
      url,
      { body, status: 200 },
    ]),
  );
  const held = new Map<string, Promise<void>>();
  const calls: string[] = [];
  const writes: Write[] = [];

  const record = (url: string, { method = "GET", ...init }: RequestInit) => {
    if (method === "GET") return url;
    // Text is JSON; raw bytes (an image) are recorded as sent.
    const body: unknown =
      typeof init.body === "string"
        ? init.body
          ? JSON.parse(init.body)
          : undefined
        : (init.body ?? undefined);
    const headers = new Headers(init.headers);
    const ifMatch = headers.get("If-Match");
    const ifNoneMatch = headers.get("If-None-Match");
    writes.push({
      url,
      method,
      body,
      ifMatch,
      ...(ifNoneMatch !== null && { ifNoneMatch }),
    });
    return `${method} ${url}`;
  };

  const fetch: Fetch = async (url, init) => {
    calls.push(url);
    const key = record(url, init);
    await held.get(url);
    if (init.signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const reply = replies.get(key) ?? "unreachable";
    if (reply === "unreachable") throw new TypeError("Failed to fetch");
    const { status, headers } = reply;
    // A 204 has no body, and `Response` refuses one.
    if (status === 204) return new Response(null, { status, headers });
    return Response.json(reply.body, { status, headers });
  };

  return {
    fetch,
    /** The URLs requested so far, in order. */
    calls,
    /** The writes requested so far. */
    writes,
    /** Serves `body` at `url` from now on. */
    serve: (
      url: string,
      body: unknown,
      status = 200,
      headers?: Record<string, string>,
    ) => void replies.set(url, { body, status, headers }),
    /** Serves an API error body with `code` at `url` from now on. */
    fail: (url: string, code: string, status = 500) =>
      void replies.set(url, { body: { error: { code, params: {} } }, status }),
    unreachable: (url: string) => void replies.set(url, "unreachable"),
    /** Holds every request to `url` until the returned release is called. */
    hold: (url: string) => {
      let release!: () => void;
      held.set(
        url,
        new Promise<void>((r) => {
          release = r;
        }),
      );
      return () => {
        held.delete(url);
        release();
      };
    },
  };
}
